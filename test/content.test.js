import assert from "node:assert/strict";
import test from "node:test";
import { buildJsonLd, safeUrl } from "../src/lib/content.js";

test("rejects executable URL schemes from CMS content", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "vbscript:msgbox(1)"]) {
    assert.equal(safeUrl(value, "#news"), "#news");
  }
  assert.equal(safeUrl("https://example.com/news"), "https://example.com/news");
  assert.equal(safeUrl("#news"), "#news");
});

test("escapes closing tags in structured data", () => {
  const content = {
    settings: { seo: { description: "</script><script>alert(1)</script>" }, profile: {}, hero: {} },
    experiences: [], education: [], certifications: [],
    skills: { groups: [], languages: [] },
  };
  const jsonLd = buildJsonLd(content, "https://example.com");
  assert.equal(jsonLd.includes("</script>"), false);
  assert.deepEqual(JSON.parse(jsonLd).description, "</script><script>alert(1)</script>");
});
