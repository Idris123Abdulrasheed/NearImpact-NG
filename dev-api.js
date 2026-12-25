// Local development only: runs the files in /api during `npm run dev`,
// so you don't need `vercel dev`. Vercel itself ignores this file.
import { existsSync } from "node:fs";
import { loadEnv } from "vite";

export default function devApi() {
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(server) {
      // Read .env.local so the API can see the Supabase keys.
      Object.assign(process.env, loadEnv(server.config.mode, server.config.root, ""));

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (!/^\/api\/[a-z0-9/_-]+$/i.test(url.pathname)) return next();
        const file = `${server.config.root}${url.pathname}.js`;

        // Give req and res the same helpers Vercel provides.
        res.status = (code) => ((res.statusCode = code), res);
        res.json = (data) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
          return res;
        };
        if (!existsSync(file)) return res.status(404).json({ error: "Not found" });

        try {
          req.query = Object.fromEntries(url.searchParams);
          let text = "";
          for await (const chunk of req) text += chunk;
          try {
            req.body = text ? JSON.parse(text) : {};
          } catch {
            return res.status(400).json({ error: "Invalid JSON" });
          }
          const mod = await server.ssrLoadModule(`${url.pathname}.js`);
          await mod.default(req, res);
        } catch (err) {
          console.error(err);
          res.status(500).json({ error: "Server error. See the terminal." });
        }
      });
    },
  };
}
