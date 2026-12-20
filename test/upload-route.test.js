import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

process.env.DATABASE_URL = "postgresql://test:test@localhost/test";
delete process.env.VERCEL;
const { ROOT_DIR } = await import("../server/db.js");

test("rejects a spoofed image and removes the uploaded file", async (t) => {
  t.mock.module("../server/lib/auth.js", {
    namedExports: {
      requireAuth: (req, _res, next) => {
        req.admin = { id: 1, username: "security-test" };
        next();
      },
      requireAjax: (_req, _res, next) => next(),
    },
  });
  const { default: adminRouter } = await import("../server/routes/admin.js");
  const { default: express } = await import("express");
  const isolatedApp = express();
  isolatedApp.use((req, _res, next) => {
    req.cookies = {};
    next();
  });
  isolatedApp.use("/api/admin", adminRouter);
  isolatedApp.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({ error: err.message });
  });
  const uploadDir = path.join(ROOT_DIR, "public", "uploads");
  const before = new Set(await fs.promises.readdir(uploadDir));
  const server = isolatedApp.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;
  const form = new FormData();
  form.append("file", new Blob(["<html>not an image</html>"], { type: "image/png" }), "spoof.png");
  const response = await fetch(`${origin}/api/admin/media/upload`, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest", Origin: origin },
    body: form,
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /contents do not match/);
  const after = await fs.promises.readdir(uploadDir);
  assert.deepEqual(after.filter((name) => !before.has(name)), []);
});
