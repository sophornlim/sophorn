import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { matchesImageSignature } from "../server/lib/image.js";

const samples = [
  ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])],
  ["image/png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])],
  ["image/gif", Buffer.from("GIF89a;not-an-html-document")],
  ["image/webp", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 ")])],
  ["image/avif", Buffer.from("....ftypavif........")],
];

test("accepts supported image signatures", async (t) => {
  const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "sophorn-image-test-"));
  t.after(() => fs.promises.rm(directory, { recursive: true, force: true }));
  for (const [mimeType, contents] of samples) {
    const filePath = path.join(directory, mimeType.replace("/", "-"));
    await fs.promises.writeFile(filePath, contents);
    assert.equal(await matchesImageSignature(filePath, mimeType), true, mimeType);
  }
});

test("rejects spoofed, truncated, and unsupported files", async (t) => {
  const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "sophorn-image-test-"));
  t.after(() => fs.promises.rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, "upload.png");
  await fs.promises.writeFile(filePath, "<html>not a png</html>");
  assert.equal(await matchesImageSignature(filePath, "image/png"), false);
  assert.equal(await matchesImageSignature(filePath, "text/html"), false);
  await fs.promises.writeFile(filePath, Buffer.from([0x89, 0x50]));
  assert.equal(await matchesImageSignature(filePath, "image/png"), false);
});
