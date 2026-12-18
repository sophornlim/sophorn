import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const root = path.dirname(fileURLToPath(import.meta.url));
const apiTarget = process.env.VITE_API_TARGET || "http://localhost:3000";

/* Copy the static asset folders from public/ into dist/ so Vercel's CDN can serve them.
   Runtime uploads (public/uploads) stay local and are intentionally not copied. */
function copyPublicAssets() {
  const folders = ["logo", "fonts", "Photos"];
  return {
    name: "copy-public-assets",
    apply: "build",
    closeBundle() {
      const outDir = path.resolve(root, "dist");
      for (const folder of folders) {
        const from = path.join(root, "public", folder);
        if (fs.existsSync(from)) fs.cpSync(from, path.join(outDir, folder), { recursive: true });
      }
    },
  };
}

/* Dev-only rewrites so /sophorn and /admin open the admin entry, matching production. */
function devRoutes() {
  return {
    name: "dev-routes",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url || "/";
        const qIndex = url.indexOf("?");
        const pathname = qIndex >= 0 ? url.slice(0, qIndex) : url;
        const query = qIndex >= 0 ? url.slice(qIndex) : "";
        if (["/sophorn", "/sophorn/", "/admin", "/admin/", "/admin.html"].includes(pathname)) {
          req.url = "/admin.html" + query;
        } else if (["/gallery", "/gallery.html", "/news", "/news.html"].includes(pathname)) {
          req.url = "/index.html" + query;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root,
  publicDir: false,
  plugins: [react(), tailwindcss(), devRoutes(), copyPublicAssets()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        public: path.resolve(root, "index.html"),
        admin: path.resolve(root, "admin.html"),
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: apiTarget },
      "/uploads": { target: apiTarget, changeOrigin: true },
      "/Photos": { target: apiTarget, changeOrigin: true },
      "/logo": { target: apiTarget, changeOrigin: true },
      "/fonts": { target: apiTarget, changeOrigin: true },
    },
  },
});
