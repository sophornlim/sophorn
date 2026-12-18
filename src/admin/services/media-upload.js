import { upload as uploadToBlob, uploadPresigned as uploadToBlobPresigned } from "@vercel/blob/client";
import { api } from "./api.js";

const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function uploadMediaFile(file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported image type. Use JPG, PNG, WebP, GIF or AVIF.");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image is too large. Maximum size is 15 MB.");
  }

  const config = await api.get("/media/upload/config");
  if (config.mode === "local") {
    const formData = new FormData();
    formData.append("file", file);
    return api.upload("/media/upload", formData);
  }
  if (!config.ready) {
    throw new Error(config.setupMessage || "Photo uploads need a public Vercel Blob store connected to this project. Add its Blob credentials in Vercel Storage and redeploy.");
  }

  const safeName = file.name.replace(/[\\/]/g, "_");
  const extensionIndex = safeName.lastIndexOf(".");
  const uniqueName = config.authMode === "oidc"
    ? extensionIndex > 0
      ? `${safeName.slice(0, extensionIndex)}-${crypto.randomUUID()}${safeName.slice(extensionIndex)}`
      : `${safeName}-${crypto.randomUUID()}`
    : safeName;
  const upload = config.authMode === "oidc" ? uploadToBlobPresigned : uploadToBlob;
  const blob = await upload(`media/${uniqueName}`, file, {
    access: "public",
    contentType: file.type,
    handleUploadUrl: "/api/admin/media/upload/token",
    headers: { "X-Requested-With": "XMLHttpRequest" },
    multipart: file.size >= 5 * 1024 * 1024,
  });

  return api.post("/media/upload/register", {
    pathname: blob.pathname,
    url: blob.url,
    originalName: file.name,
  });
}
