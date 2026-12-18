/* Local / long-running server entry: starts the Express app from app.js and handles shutdown. */
import fs from "node:fs";
import path from "node:path";
import app from "./app.js";
import { pool, query, ROOT_DIR, safeDbError } from "./db.js";

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.join(ROOT_DIR, "dist");

/* ---------------- start ---------------- */

const server = app.listen(PORT, () => {
  console.log(`\n  Sophorn Lim — dynamic site & CMS`);
  console.log(`  Site   : http://localhost:${PORT}/`);
  console.log(`  Admin  : http://localhost:${PORT}/sophorn`);
  console.log(`  Health : http://localhost:${PORT}/api/health`);
  if (!fs.existsSync(path.join(distDir, "index.html")) || !fs.existsSync(path.join(distDir, "admin.html"))) {
    console.log(`  Frontend: dist/ not found — run \`npm run build\` first.`);
  }
  console.log("");
  query("select current_database() as db, now() as time")
    .then((r) => console.log(`  Database connected: ${r.rows[0].db}`))
    .catch((err) => console.error(`  Database connection failed: ${safeDbError(err)}`));
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Set a different PORT in .env and restart.`);
    process.exit(1);
  }
  console.error("Server error:", err.message);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received — shutting down…`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
