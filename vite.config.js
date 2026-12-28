import { defineConfig } from "vite";
import { arenaApi } from "./server/api.js";
function attach(server) {
  const api = arenaApi();
  server.middlewares.use(api.handle);
  server.httpServer?.once("close", api.close);
}
export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.ascend/**",
        "**/*.sqlite*",
      ],
    },
  },
  plugins: [
    {
      name: "ascend-combat",
      configureServer: attach,
      configurePreviewServer: attach,
    },
  ],
});
