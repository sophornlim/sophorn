import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL = "postgresql://test:test@localhost/test";
const { requireAjax } = await import("../server/lib/auth.js");

function check(headers, protocol = "https") {
  let status = 200;
  let nextCalled = false;
  const req = { protocol, get: (name) => headers[name.toLowerCase()] };
  const res = { status(code) { status = code; return this; }, json() { return this; } };
  requireAjax(req, res, () => { nextCalled = true; });
  return { status, nextCalled };
}

const ajax = { "x-requested-with": "XMLHttpRequest" };

test("allows a same-origin AJAX request", () => {
  assert.deepEqual(check({ ...ajax, origin: "https://example.com", host: "example.com" }), { status: 200, nextCalled: true });
});

test("rejects missing headers, cross-origin requests, and scheme confusion", () => {
  assert.equal(check({ origin: "https://example.com", host: "example.com" }).status, 403);
  assert.equal(check({ ...ajax, host: "example.com" }).status, 403);
  assert.equal(check({ ...ajax, origin: "https://attacker.example", host: "example.com" }).status, 403);
  assert.equal(check({ ...ajax, origin: "http://example.com", host: "example.com" }).status, 403);
  assert.equal(check({ ...ajax, origin: "null", host: "example.com" }).status, 403);
});
