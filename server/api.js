import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { matches } from "./matches.js";

export function arenaApi() {
  const dir = resolve(process.env.ASCEND_DATA ?? ".ascend");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(dir, "arena.sqlite"));
  db.exec(
    "CREATE TABLE IF NOT EXISTS scores (id TEXT PRIMARY KEY, points INTEGER); CREATE TABLE IF NOT EXISTS blocks (a TEXT,b TEXT, PRIMARY KEY(a,b))",
  );
  const lookup = db.prepare("SELECT points FROM scores WHERE id=?");
  const win = db.prepare(
    "INSERT INTO scores VALUES (?,?) ON CONFLICT(id) DO UPDATE SET points=points+excluded.points",
  );
  const blocked = db.prepare("SELECT 1 FROM blocks WHERE a=? AND b=?");
  const block = db.prepare("INSERT OR IGNORE INTO blocks VALUES (?,?)");
  const game = matches({
    read: (id) => lookup.get(id)?.points ?? 0,
    win: (id, n) => win.run(id, n),
    blocked: (a, b) => blocked.get(...[a, b].sort()),
    block: (a, b) => block.run(...[a, b].sort()),
  });
  const timer = setInterval(game.sweep, 500).unref();
  async function handle(req, res, next) {
    if (req.url !== "/api/arena") return next();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    function reject(code) {
      res.statusCode = code;
      res.end("{}");
    }
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      return reject(403);
    try {
      if (
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      )
        return reject(403);
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1500) return reject(413);
      }
      const data = JSON.parse(body);
      if (typeof data?.tab !== "string" || !/^[a-f0-9-]{36}$/.test(data.tab))
        return reject(400);
      let key = req.headers.cookie?.match(
        /(?:^|; *)ascendCombat=([a-f0-9]{64})(?:;|$)/,
      )?.[1];
      if (!key) {
        if (data.action !== "hello") return reject(401);
        key = randomBytes(32).toString("hex");
        res.setHeader(
          "Set-Cookie",
          "ascendCombat=" +
            key +
            "; Path=/api/arena; HttpOnly; SameSite=Strict; Max-Age=31536000" +
            (req.socket.encrypted || req.headers.origin?.startsWith("https:")
              ? "; Secure"
              : ""),
        );
      }
      const id = createHash("sha256").update(key).digest("hex");
      res.end(JSON.stringify(game.command(id, data)));
    } catch (error) {
      reject(error instanceof SyntaxError ? 400 : 500);
    }
  }
  return {
    handle,
    close() {
      clearInterval(timer);
      db.close();
    },
  };
}
