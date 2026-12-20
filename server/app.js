/* Express application: API routes, allow-listed static assets, SPA pages and error handling. */
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { query, ROOT_DIR, safeDbError } from "./db.js";
import { asyncHandler, HttpError } from "./lib/util.js";
import publicRouter from "./routes/public.js";
import authRouter from "./routes/auth.js";
import adminRouter from "./routes/admin.js";

const app = express();
const isProd = process.env.NODE_ENV === "production";
const distDir = path.join(ROOT_DIR, "dist");
const publicDir = path.join(ROOT_DIR, "public");

app.disable("x-powered-by");
app.set("trust proxy", 1);

/* ---------------- security headers ---------------- */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'", "https://vercel.com"],
        mediaSrc: ["'self'", "https:"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

/* ---------------- helpers ---------------- */

function errorPage(status, message) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${status} · Sophorn Lim</title>
<link rel="icon" type="image/png" href="/logo/logo.png">
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F7F5F0;color:#111;font:400 17px/1.6 Ubuntu,sans-serif;padding:24px;text-align:center}
  main{max-width:520px}
  img{width:72px;height:72px;object-fit:contain;margin-bottom:18px}
  h1{font-size:44px;line-height:1.1;margin:0 0 10px;letter-spacing:-.02em}
  p{color:#555;margin:0 0 22px}
  a{display:inline-block;padding:12px 22px;border-radius:999px;background:#111;color:#fff;text-decoration:none;font-weight:500}
  a:hover{background:#C2410C}
</style>
</head>
<body>
<main>
  <img src="/logo/logo.png" alt="">
  <h1>${status}</h1>
  <p>${String(message).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</p>
  <a href="/">Back to home</a>
</main>
</body>
</html>`;
}

/** Send a built Vite HTML entry from dist/ with a friendly message if the build is missing. */
function sendClientPage(res, fileName, cacheControl) {
  res.set("Cache-Control", cacheControl);
  res.sendFile(path.join(distDir, fileName), (err) => {
    if (!err || res.headersSent) return;
    console.error(`[client] could not send ${fileName}:`, err.code || err.message);
    res
      .status(503)
      .type("html")
      .send(errorPage(503, "The website build is missing. Run `npm run build` and restart the server."));
  });
}

/* ---------------- api ---------------- */

app.use("/api", publicRouter);
app.use("/api/admin", authRouter);
app.use("/api/admin", adminRouter);

/* ---------------- seo helpers ---------------- */

async function canonicalBase() {
  try {
    const r = await query("select value from site_settings where key = 'seo'");
    const base = String(r.rows[0]?.value?.canonical_base || "").trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(base) ? base : "";
  } catch (_) {
    return "";
  }
}

app.get(
  "/robots.txt",
  asyncHandler(async (_req, res) => {
    const base = await canonicalBase();
    const lines = ["User-agent: *", "Allow: /", "Disallow: /sophorn", "Disallow: /admin"];
    if (base) lines.push("", `Sitemap: ${base}/sitemap.xml`);
    res.type("text/plain").send(lines.join("\n") + "\n");
  })
);

app.get(
  "/sitemap.xml",
  asyncHandler(async (_req, res) => {
    const base = await canonicalBase();
    if (!base) throw new HttpError(404, "Sitemap is unavailable until a canonical site URL is configured.");
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${base}/`, priority: "1.0" },
      { loc: `${base}/gallery.html`, priority: "0.7" },
      { loc: `${base}/news.html`, priority: "0.6" },
    ];
    const body =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
        .join("\n") +
      `\n</urlset>\n`;
    res.type("application/xml").send(body);
  })
);

/* ---------------- static assets (allow-listed only) ---------------- */

const assetOptions = {
  index: false,
  dotfiles: "deny",
  maxAge: isProd ? "7d" : 0,
};

/* Hashed Vite build assets (JS/CSS bundles emitted into dist/assets). */
app.use(
  "/assets",
  express.static(path.join(distDir, "assets"), {
    index: false,
    dotfiles: "deny",
    maxAge: isProd ? "1y" : 0,
    immutable: isProd,
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);

app.use("/logo", express.static(path.join(publicDir, "logo"), assetOptions));
app.use("/fonts", express.static(path.join(publicDir, "fonts"), assetOptions));
app.use("/Photos", express.static(path.join(publicDir, "Photos"), assetOptions));

app.use(
  "/uploads",
  express.static(path.join(publicDir, "uploads"), {
    index: false,
    dotfiles: "deny",
    maxAge: isProd ? "7d" : "1h",
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);

app.get("/favicon.ico", (_req, res) => {
  res.sendFile(path.join(publicDir, "logo", "logo.png"));
});

/* ---------------- public SPA + admin panel (Vite build) ---------------- */

const PUBLIC_PAGES = ["/", "/index.html", "/gallery", "/gallery.html", "/news", "/news.html"];

app.get(PUBLIC_PAGES, (_req, res) => {
  sendClientPage(res, "index.html", "no-cache");
});

app.get(["/sophorn", "/sophorn/"], (_req, res) => {
  sendClientPage(res, "admin.html", "no-store");
});

/* Older /admin bookmarks land on the new panel address. */
app.get(["/admin", "/admin/"], (_req, res) => res.redirect(302, "/sophorn"));

/* ---------------- 404 + error handling ---------------- */

app.use((req, res) => {
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.status(404).type("html").send(errorPage(404, "The page you are looking for could not be found."));
});

app.use((err, req, res, _next) => {
  if (res.headersSent) return;
  const wantsJson = req.originalUrl.startsWith("/api/");

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body." });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large." });
  }

  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} —`, safeDbError(err));
  }
  const message = status >= 500 ? "Something went wrong on our side. Please try again in a moment." : String(err.message || "Request failed.");

  if (wantsJson) return res.status(status).json({ error: message });
  res.status(status).type("html").send(errorPage(status, message));
});

export default app;
