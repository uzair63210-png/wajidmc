import { createServer } from "node:http";
import { createReadStream, stat } from "node:fs";
import { resolve, extname } from "node:path";
import { arenaApi } from "./api.js";

const api = arenaApi();
const root = resolve("dist");
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".html": "text/html",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
export const server = createServer((req, res) =>
  api.handle(req, res, () => {
    const path = req.url.split("?")[0];
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(root + "/") || !["GET", "HEAD"].includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    stat(file, (err, s) => {
      if (err || !s.isFile()) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[extname(file)] ?? "application/octet-stream",
        "Content-Length": s.size,
        "X-Content-Type-Options": "nosniff",
      });
      if (req.method === "HEAD") return res.end();
      createReadStream(file)
        .on("error", () => res.destroy())
        .pipe(res);
    });
  }),
);
server.on("close", api.close);
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? "0.0.0.0");
