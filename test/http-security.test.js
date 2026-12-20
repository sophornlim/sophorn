import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL = "postgresql://test:test@localhost/test";
const { default: app } = await import("../server/app.js");

test("serves a restrictive Content Security Policy", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/missing-page`);
  const csp = response.headers.get("content-security-policy") || "";
  assert.equal(response.status, 404);
  assert.match(csp, /script-src 'self'(;|$)/);
  const scriptDirective = csp.split(";").find((directive) => directive.trim().startsWith("script-src "));
  assert.equal(scriptDirective.includes("unsafe-inline"), false);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'self'/);
});
