import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { del as deleteBlob, head as getBlobMetadata, issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { query, withTransaction, ROOT_DIR } from "../db.js";
import { requireAuth, requireAjax } from "../lib/auth.js";
import { asyncHandler, HttpError, toId, logActivity } from "../lib/util.js";
import { matchesImageSignature } from "../lib/image.js";

const router = Router();
const uploadDir = path.join(ROOT_DIR, "public", "uploads");
/* Vercel functions have a read-only filesystem; local uploads stay enabled everywhere else. */
const localUploadsEnabled = !process.env.VERCEL;
if (localUploadsEnabled) fs.mkdirSync(uploadDir, { recursive: true });

router.use(requireAuth);
router.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return requireAjax(req, res, next);
  next();
});

/* ========================================================================== */
/*  Resource definitions (whitelisted tables + columns)                       */
/* ========================================================================== */

const RESOURCES = {
  "summary-facts": {
    table: "summary_facts",
    label: "Summary fact",
    fields: {
      label_en: "text", label_km: "text", value_en: "text", value_km: "text",
      sort_order: "int", is_visible: "bool",
    },
    required: ["value_en"],
    desc: (r) => r.value_en || r.value_km || "fact",
  },
  "summary-stats": {
    table: "summary_stats",
    label: "Summary stat",
    fields: {
      figure_en: "text", figure_km: "text", label_en: "text", label_km: "text",
      sort_order: "int", is_visible: "bool",
    },
    required: ["figure_en", "label_en"],
    desc: (r) => `${r.figure_en || r.figure_km} — ${r.label_en || r.label_km}`,
  },
  "education": {
    table: "education",
    label: "Education",
    fields: {
      period_en: "text", period_km: "text", degree_en: "text", degree_km: "text",
      school_en: "text", school_km: "text", location_en: "text", location_km: "text",
      sort_order: "int", is_visible: "bool",
    },
    required: ["degree_en"],
    desc: (r) => r.degree_en || r.degree_km || "degree",
  },
  "certifications": {
    table: "certifications",
    label: "Certification",
    fields: {
      title_en: "text", title_km: "text", category_en: "text", category_km: "text",
      sort_order: "int", is_visible: "bool",
    },
    required: ["title_en"],
    desc: (r) => r.title_en || r.title_km || "certification",
  },
  "skill-groups": {
    table: "skill_groups",
    label: "Skill group",
    fields: { title_en: "text", title_km: "text", sort_order: "int", is_visible: "bool" },
    required: ["title_en"],
    desc: (r) => r.title_en || r.title_km || "skill group",
  },
  "skills": {
    table: "skills",
    label: "Skill",
    fields: { group_id: "int", name_en: "text", name_km: "text", sort_order: "int" },
    required: ["group_id", "name_en"],
    desc: (r) => r.name_en || r.name_km || "skill",
    listOrder: "group_id asc, sort_order asc, id asc",
  },
  "languages": {
    table: "languages",
    label: "Language",
    fields: { name_en: "text", name_km: "text", level_en: "text", level_km: "text", sort_order: "int", is_visible: "bool" },
    required: ["name_en", "level_en"],
    desc: (r) => `${r.name_en || r.name_km} — ${r.level_en || r.level_km}`,
  },
  "references": {
    table: "referees",
    label: "Reference",
    fields: {
      initials: "text", name_en: "text", name_km: "text", title_en: "text", title_km: "text",
      org_en: "text", org_km: "text", phone: "text", email: "text", sort_order: "int", is_visible: "bool",
    },
    required: ["name_en"],
    desc: (r) => r.name_en || r.name_km || "reference",
  },
  "achievements": {
    table: "achievements",
    label: "Achievement",
    fields: {
      tag_en: "text", tag_km: "text", title_en: "text", title_km: "text",
      description_en: "text", description_km: "text", sort_order: "int", is_visible: "bool",
    },
    required: ["title_en", "description_en"],
    desc: (r) => r.title_en || r.title_km || "achievement",
  },
  "gallery-photos": {
    table: "gallery_photos",
    label: "Gallery photo",
    fields: {
      thumb_url: "text", large_url: "text", alt_en: "text", alt_km: "text",
      caption_en: "text", caption_km: "text", taken_on: "date",
      sort_order: "int", is_visible: "bool", show_in_coverflow: "bool",
    },
    required: ["thumb_url"],
    desc: (r) => r.caption_en || r.caption_km || r.alt_en || r.alt_km || plainDate(r.taken_on) || r.thumb_url || "photo",
  },
  "signal-categories": {
    table: "signal_categories",
    label: "Knowledge category",
    fields: { slug: "slug", label_en: "text", label_km: "text", sort_order: "int" },
    required: ["slug", "label_en"],
    desc: (r) => `${r.label_en || r.label_km} (${r.slug})`,
  },
  "signals": {
    table: "signals",
    label: "Knowledge signal",
    fields: {
      category_slug: "text", tag_en: "text", tag_km: "text", meta_en: "text", meta_km: "text",
      title_en: "text", title_km: "text", body_en: "text", body_km: "text",
      link_label_en: "text", link_label_km: "text", link_url: "text", hue: "int",
      sort_order: "int", is_visible: "bool",
    },
    required: ["category_slug", "title_en", "body_en"],
    desc: (r) => r.title_en || r.title_km || "signal",
    clamps: { hue: [0, 360] },
  },
};

function hasSort(fields) {
  return Object.prototype.hasOwnProperty.call(fields, "sort_order");
}

/** Format a date value (Date from pg or YYYY-MM-DD string) as plain YYYY-MM-DD. */
function plainDate(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  }
  return String(value).slice(0, 10);
}

function coerceValue(type, value, key) {
  switch (type) {
    case "bool":
      return value === true || value === 1 || value === "1" || value === "true" || value === "on";
    case "int": {
      const n = Number.parseInt(value, 10);
      if (!Number.isFinite(n)) throw new HttpError(400, `${key} must be a number.`);
      return n;
    }
    case "date": {
      if (value === null || value === undefined || value === "") return null;
      const s = String(value).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`))) {
        throw new HttpError(400, `${key} must be a valid date (YYYY-MM-DD).`);
      }
      return s;
    }
    case "slug": {
      const s = String(value ?? "").trim().toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) {
        throw new HttpError(400, "Slug may only contain lowercase letters, numbers and single dashes.");
      }
      return s;
    }
    default: {
      if (value === null || value === undefined) return "";
      const s = String(value).trim();
      if (s.length > 30000) throw new HttpError(400, `${key} is too long.`);
      return s;
    }
  }
}

function readFields(spec, body, { partial }) {
  const values = {};
  const src = body && typeof body === "object" ? body : {};
  for (const [key, type] of Object.entries(spec.fields)) {
    if (!Object.prototype.hasOwnProperty.call(src, key)) continue;
    let val = coerceValue(type, src[key], key);
    const clamp = spec.clamps && spec.clamps[key];
    if (clamp) val = Math.min(clamp[1], Math.max(clamp[0], val));
    values[key] = val;
  }
  for (const key of spec.required || []) {
    const present = Object.prototype.hasOwnProperty.call(values, key);
    if (!partial && present) {
      const v = values[key];
      if (v === "" || v === null || v === undefined) throw new HttpError(400, `${key.replace(/_/g, " ")} is required.`);
    }
    if (!partial && !present) throw new HttpError(400, `${key.replace(/_/g, " ")} is required.`);
    if (partial && present) {
      const v = values[key];
      if (v === "" || v === null || v === undefined) throw new HttpError(400, `${key.replace(/_/g, " ")} is required.`);
    }
  }
  return values;
}

function friendlyDbError(err) {
  if (err && err.code === "23505") return new HttpError(409, "That value is already in use.");
  if (err && err.code === "23503") return new HttpError(400, "The selected related item does not exist.");
  return err;
}

/* ========================================================================== */
/*  Dashboard                                                                 */
/* ========================================================================== */

router.get("/dashboard", asyncHandler(async (_req, res) => {
  const [counts, activity, recentMedia] = await Promise.all([
    query(`select
      (select count(*)::int from experiences) as experiences,
      (select count(*)::int from education) as education,
      (select count(*)::int from certifications) as certifications,
      (select count(*)::int from skill_groups) as skill_groups,
      (select count(*)::int from skills) as skills,
      (select count(*)::int from referees) as referees,
      (select count(*)::int from achievements) as achievements,
      (select count(*)::int from gallery_photos) as gallery_photos,
      (select count(*)::int from signals) as signals,
      (select count(*)::int from signal_categories) as signal_categories,
      (select count(*)::int from media) as media,
      (select count(*)::int from experiences where is_visible) as visible_experiences,
      (select count(*)::int from achievements where is_visible) as visible_achievements,
      (select count(*)::int from gallery_photos where is_visible) as visible_gallery,
      (select count(*)::int from signals where is_visible) as visible_signals`),
    query(`select l.id, l.action, l.entity, l.entity_id, l.summary, l.created_at,
                  a.username, a.display_name
           from activity_log l left join admins a on a.id = l.admin_id
           order by l.created_at desc, l.id desc limit 12`),
    query(`select id, url, original_name, mime_type, size_bytes, created_at
           from media order by created_at desc, id desc limit 6`),
  ]);
  res.json({
    counts: counts.rows[0],
    recent_activity: activity.rows,
    recent_media: recentMedia.rows,
  });
}));

/* ========================================================================== */
/*  Settings (grouped JSON documents)                                         */
/* ========================================================================== */

const SETTING_KEYS = ["seo", "profile", "hero", "summary", "sections", "footer", "extras"];

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function sanitizeSetting(value, depth = 0) {
  if (depth > 6) throw new HttpError(400, "Settings are nested too deeply.");
  if (value === null) return "";
  if (typeof value === "string") {
    if (value.length > 20000) throw new HttpError(400, "A settings value is too long.");
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.map((v) => sanitizeSetting(v, depth + 1));
  if (isPlainObject(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (!/^[a-zA-Z0-9_-]{1,60}$/.test(k)) throw new HttpError(400, "Invalid settings key.");
      out[k] = sanitizeSetting(v, depth + 1);
    }
    return out;
  }
  throw new HttpError(400, "Invalid settings value.");
}

function deepMerge(base, patch) {
  if (!isPlainObject(base) || !isPlainObject(patch)) return patch;
  const out = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    out[k] = isPlainObject(v) && isPlainObject(base[k]) ? deepMerge(base[k], v) : v;
  }
  return out;
}

router.get("/settings", asyncHandler(async (_req, res) => {
  const rows = await query("select key, value from site_settings");
  const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, {}]));
  for (const row of rows.rows) out[row.key] = row.value || {};
  res.json(out);
}));

router.put("/settings/:key", asyncHandler(async (req, res) => {
  const key = String(req.params.key || "");
  if (!SETTING_KEYS.includes(key)) throw new HttpError(404, "Unknown settings group.");
  if (!isPlainObject(req.body)) throw new HttpError(400, "Settings payload must be an object.");
  const patch = sanitizeSetting(req.body);

  const existing = await query("select value from site_settings where key = $1", [key]);
  const merged = deepMerge(existing.rowCount ? existing.rows[0].value || {} : {}, patch);
  const saved = await query(
    `insert into site_settings (key, value) values ($1, $2::jsonb)
     on conflict (key) do update set value = excluded.value
     returning key, value`,
    [key, JSON.stringify(merged)]
  );
  await logActivity(req.admin.id, "update", "settings", key, `Updated “${key}” settings`);
  res.json({ key: saved.rows[0].key, value: saved.rows[0].value });
}));

/* ========================================================================== */
/*  Experiences (with nested bullets)                                         */
/* ========================================================================== */

const EXP_FIELDS = {
  date_range_en: "text", date_range_km: "text",
  title_en: "text", title_km: "text", org_en: "text", org_km: "text",
  is_featured: "bool", is_wide: "bool", is_visible: "bool", sort_order: "int",
};

function readBullets(raw) {
  if (!Array.isArray(raw)) return [];
  if (raw.length > 300) throw new HttpError(400, "Too many bullet points.");
  const out = [];
  for (const item of raw) {
    const textEn = String(item?.text_en ?? "").trim();
    const textKm = String(item?.text_km ?? "").trim();
    if (!textEn && !textKm) continue;
    if (textEn.length > 10000 || textKm.length > 10000) throw new HttpError(400, "A bullet point is too long.");
    out.push({ text_en: textEn, text_km: textKm });
  }
  return out;
}

async function insertBullets(db, experienceId, bullets) {
  for (let i = 0; i < bullets.length; i++) {
    await db.query(
      "insert into experience_bullets (experience_id, text_en, text_km, sort_order) values ($1, $2, $3, $4)",
      [experienceId, bullets[i].text_en, bullets[i].text_km, i + 1]
    );
  }
}

async function getExperience(id, db = { query }) {
  const exp = await db.query("select * from experiences where id = $1", [id]);
  if (!exp.rowCount) return null;
  const bullets = await db.query(
    "select id, text_en, text_km, sort_order from experience_bullets where experience_id = $1 order by sort_order asc, id asc",
    [id]
  );
  return { ...exp.rows[0], bullets: bullets.rows };
}

router.get("/experiences", asyncHandler(async (_req, res) => {
  const exps = await query("select * from experiences order by sort_order asc, id asc");
  const bullets = await query("select * from experience_bullets order by experience_id asc, sort_order asc, id asc");
  const byExp = new Map();
  for (const b of bullets.rows) {
    if (!byExp.has(b.experience_id)) byExp.set(b.experience_id, []);
    byExp.get(b.experience_id).push(b);
  }
  res.json(exps.rows.map((e) => ({ ...e, bullets: byExp.get(e.id) || [] })));
}));

router.post("/experiences", asyncHandler(async (req, res) => {
  const spec = { fields: EXP_FIELDS, required: ["title_en"] };
  const values = readFields(spec, req.body, { partial: false });
  const bullets = readBullets(req.body?.bullets);

  const record = await withTransaction(async (client) => {
    if (!hasSort(values) || !("sort_order" in values)) {
      const next = await client.query("select coalesce(max(sort_order),0)+1 as next from experiences");
      values.sort_order = next.rows[0].next;
    }
    const keys = Object.keys(values);
    const params = Object.values(values);
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
    const inserted = await client.query(
      `insert into experiences (${keys.join(", ")}) values (${placeholders}) returning id`,
      params
    );
    await insertBullets(client, inserted.rows[0].id, bullets);
    return getExperience(inserted.rows[0].id, client);
  });
  await logActivity(req.admin.id, "create", "experience", record.id, `Added experience “${record.title_en}”`);
  res.status(201).json(record);
}));

router.put("/experiences/:id", asyncHandler(async (req, res) => {
  const id = toId(req.params.id);
  const existing = await query("select id from experiences where id = $1", [id]);
  if (!existing.rowCount) throw new HttpError(404, "Experience not found.");
  const spec = { fields: EXP_FIELDS, required: ["title_en"] };
  const values = readFields(spec, req.body, { partial: true });
  const replaceBullets = Array.isArray(req.body?.bullets);
  const bullets = replaceBullets ? readBullets(req.body.bullets) : null;
  if (!Object.keys(values).length && !replaceBullets) throw new HttpError(400, "No changes provided.");

  const record = await withTransaction(async (client) => {
    if (Object.keys(values).length) {
      const keys = Object.keys(values);
      const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
      await client.query(`update experiences set ${sets} where id = $${keys.length + 1}`, [
        ...Object.values(values), id,
      ]);
    }
    if (replaceBullets) {
      await client.query("delete from experience_bullets where experience_id = $1", [id]);
      await insertBullets(client, id, bullets);
    }
    return getExperience(id, client);
  });
  await logActivity(req.admin.id, "update", "experience", id, `Updated experience “${record.title_en}”`);
  res.json(record);
}));

router.delete("/experiences/:id", asyncHandler(async (req, res) => {
  const id = toId(req.params.id);
  const deleted = await query("delete from experiences where id = $1 returning id, title_en", [id]);
  if (!deleted.rowCount) throw new HttpError(404, "Experience not found.");
  await logActivity(req.admin.id, "delete", "experience", id, `Deleted experience “${deleted.rows[0].title_en}”`);
  res.json({ ok: true });
}));

/* ========================================================================== */
/*  Media library                                                             */
/* ========================================================================== */

const ALLOWED_IMAGE_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["image/avif", ".avif"],
]);
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const PUBLIC_BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";
const PRIVATE_BLOB_HOST_SUFFIX = ".private.blob.vercel-storage.com";
/* No completion callback is used; the SDK still requires a key to verify callback events. */
const uploadWebhookPublicKey = process.env.SOPHORN_WEBHOOK_PUBLIC_KEY ||
  process.env.SOPHORN_BLOB_WEBHOOK_PUBLIC_KEY ||
  process.env.BLOB_WEBHOOK_PUBLIC_KEY || crypto
  .generateKeyPairSync("ed25519")
  .publicKey.export({ type: "spki", format: "pem" });

function getBlobSdkOptions() {
  const prefixedToken = process.env.SOPHORN_READ_WRITE_TOKEN || process.env.SOPHORN_BLOB_READ_WRITE_TOKEN;
  const prefixedStoreId = process.env.SOPHORN_STORE_ID || process.env.SOPHORN_BLOB_STORE_ID;
  if (prefixedToken) return { token: prefixedToken };
  if (prefixedStoreId && process.env.VERCEL_OIDC_TOKEN) return { storeId: prefixedStoreId };
  if (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID) return { storeId: process.env.BLOB_STORE_ID };
  if (process.env.BLOB_READ_WRITE_TOKEN) return { token: process.env.BLOB_READ_WRITE_TOKEN };
  return null;
}

function getBlobUploadAuthMode() {
  const options = getBlobSdkOptions();
  if (options?.token) return "read-write";
  if (options?.storeId) return "oidc";
  return null;
}

function validateBlobUploadPath(pathname) {
  if (!pathname.startsWith("media/") || pathname.includes("..")) {
    throw new HttpError(400, "Invalid image upload path.");
  }
}

function safeBlobErrorMessage(error) {
  return String(error?.message || error?.name || "Unknown Blob error")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/vercel_blob_[^\s"',]+/gi, "[redacted]")
    .replace(/[\r\n]+/g, " ")
    .slice(0, 240);
}

router.get("/media/upload/config", asyncHandler(async (_req, res) => {
  const authMode = getBlobUploadAuthMode();
  res.json({
    mode: localUploadsEnabled ? "local" : "vercel-blob",
    authMode,
    ready: localUploadsEnabled || Boolean(authMode),
  });
}));

router.post("/media/upload/token", asyncHandler(async (req, res) => {
  const blobSdkOptions = getBlobSdkOptions();
  if (!blobSdkOptions) {
    throw new HttpError(503, "Photo uploads need a public Vercel Blob store connected with BLOB_STORE_ID and OIDC, BLOB_READ_WRITE_TOKEN, or matching SOPHORN-prefixed credentials, then redeployed.");
  }

  const allowedContentTypes = [...ALLOWED_IMAGE_TYPES.keys()];
  let response;
  try {
    response = await handleUploadPresigned({
      body: req.body,
      request: req,
      webhookPublicKey: uploadWebhookPublicKey,
      getSignedToken: async (pathname) => {
        validateBlobUploadPath(pathname);
        const token = await issueSignedToken({
          ...blobSdkOptions,
          pathname,
          operations: ["put"],
          allowedContentTypes,
          maximumSizeInBytes: MAX_IMAGE_SIZE,
          validUntil: Date.now() + 10 * 60 * 1000,
        });
        return {
          token,
          urlOptions: {
            allowedContentTypes,
            maximumSizeInBytes: MAX_IMAGE_SIZE,
            validUntil: token.validUntil,
          },
        };
      },
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    const details = safeBlobErrorMessage(error);
    console.error(`[blob] upload authorization failed (${error?.name || "Error"}): ${details}`);
    return res.status(502).json({ error: `Vercel Blob could not authorize this upload: ${details}` });
  }
  res.json(response);
}));

router.post("/media/upload/register", asyncHandler(async (req, res) => {
  const pathname = String(req.body?.pathname || "");
  const rawUrl = String(req.body?.url || "");
  const originalName = String(req.body?.originalName || "").replace(/[\x00-\x1f]/g, "").slice(0, 200);
  let url;
  try {
    url = new URL(rawUrl);
  } catch (_) {
    throw new HttpError(400, "Invalid image URL.");
  }
  if (url.protocol !== "https:") {
    throw new HttpError(400, "Image URL must use HTTPS.");
  }
  if (url.hostname.endsWith(PRIVATE_BLOB_HOST_SUFFIX)) {
    throw new HttpError(400, "The active Blob store is private. Connect the new public Blob store to the sophorn project for Production, then redeploy.");
  }
  if (!url.hostname.endsWith(PUBLIC_BLOB_HOST_SUFFIX)) {
    throw new HttpError(400, "Image must be uploaded to this project's public Vercel Blob store.");
  }
  if (!pathname.startsWith("media/") || pathname.includes("..")) {
    throw new HttpError(400, "Image must be uploaded to this project's public Vercel Blob store.");
  }

  const blob = await getBlobMetadata(url.href, getBlobSdkOptions() || {});
  if (blob.pathname !== pathname) throw new HttpError(400, "The uploaded image path did not match the Blob file path.");
  if (blob.size > MAX_IMAGE_SIZE) throw new HttpError(400, "The uploaded image exceeds the 15 MB limit.");
  if (!ALLOWED_IMAGE_TYPES.has(blob.contentType)) {
    throw new HttpError(400, `Blob returned an unsupported image type (${blob.contentType || "unknown"}).`);
  }

  const inserted = await query(
    `insert into media (filename, original_name, url, mime_type, size_bytes, uploaded_by)
     values ($1, $2, $3, $4, $5, $6) returning *`,
    [blob.pathname, originalName || path.basename(blob.pathname), blob.url, blob.contentType, blob.size, req.admin.id]
  );
  await logActivity(req.admin.id, "upload", "media", inserted.rows[0].id, `Uploaded image “${originalName || path.basename(blob.pathname)}”`);
  res.status(201).json(inserted.rows[0]);
}));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_IMAGE_TYPES.get(file.mimetype) || ".bin";
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
    },
  }),
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      return cb(new HttpError(400, "Unsupported image type. Use JPG, PNG, WebP, GIF or AVIF."));
    }
    cb(null, true);
  },
});

router.get("/media", asyncHandler(async (_req, res) => {
  const rows = await query("select * from media order by created_at desc, id desc");
  res.json(rows.rows);
}));

router.post("/media/upload", (req, res, next) => {
  if (!localUploadsEnabled) {
    return res.status(503).json({
      error: "Use the persistent Vercel Blob upload flow for this deployment.",
    });
  }
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") return next(new HttpError(400, "Image is too large. Maximum size is 15 MB."));
      return next(new HttpError(400, err.message));
    }
    next(err);
  });
}, asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "No image file was uploaded.");
  try {
    if (!await matchesImageSignature(req.file.path, req.file.mimetype)) {
      throw new HttpError(400, "The file contents do not match the declared image type.");
    }
    const url = `/uploads/${req.file.filename}`;
    const originalName = String(req.file.originalname || "").slice(0, 200);
    const inserted = await query(
      `insert into media (filename, original_name, url, mime_type, size_bytes, uploaded_by)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [req.file.filename, originalName, url, req.file.mimetype, req.file.size, req.admin.id]
    );
    await logActivity(req.admin.id, "upload", "media", inserted.rows[0].id, `Uploaded image “${originalName}”`);
    res.status(201).json(inserted.rows[0]);
  } catch (err) {
    await fs.promises.unlink(req.file.path).catch((unlinkError) => {
      if (unlinkError.code !== "ENOENT") console.error("[upload] could not remove rejected file:", unlinkError.message);
    });
    throw err;
  }
}));

router.delete("/media/:id", asyncHandler(async (req, res) => {
  const id = toId(req.params.id);
  const found = await query("select * from media where id = $1", [id]);
  if (!found.rowCount) throw new HttpError(404, "Media item not found.");
  const row = found.rows[0];
  if (String(row.url || "").startsWith("https://") && row.filename.startsWith("media/")) {
    await deleteBlob(row.url, getBlobSdkOptions() || {});
  } else {
    const filePath = path.resolve(uploadDir, row.filename);
    if (filePath.startsWith(uploadDir + path.sep)) {
      try { await fs.promises.unlink(filePath); } catch (err) { if (err.code !== "ENOENT") throw err; }
    }
  }
  await query("delete from media where id = $1", [id]);
  await logActivity(req.admin.id, "delete", "media", id, `Deleted image “${row.original_name || row.filename}”`);
  res.json({ ok: true });
}));

/* ========================================================================== */
/*  Reorder                                                                   */
/* ========================================================================== */

router.post("/reorder", asyncHandler(async (req, res) => {
  const resource = String(req.body?.resource || "");
  const spec = RESOURCES[resource] || (resource === "experiences" ? { table: "experiences" } : null);
  if (!spec) throw new HttpError(400, "Unknown resource for reorder.");
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 2000) {
    throw new HttpError(400, "ids must be a non-empty array.");
  }
  const clean = ids.map(toId);
  await withTransaction(async (client) => {
    for (let i = 0; i < clean.length; i++) {
      await client.query(`update ${spec.table} set sort_order = $1 where id = $2`, [i + 1, clean[i]]);
    }
  });
  res.json({ ok: true });
}));

/* ========================================================================== */
/*  Generic resources (listed after the specific routes above)                */
/* ========================================================================== */

function getSpec(resource) {
  const spec = RESOURCES[resource];
  if (!spec) throw new HttpError(404, "Unknown resource.");
  return spec;
}

function orderClause(spec) {
  if (spec.listOrder) return spec.listOrder;
  return hasSort(spec.fields) ? "sort_order asc, id asc" : "id asc";
}

/** Return date columns as plain YYYY-MM-DD strings so browsers in any timezone edit the exact day. */
function normalizeDates(spec, row) {
  if (!row) return row;
  for (const [key, type] of Object.entries(spec.fields)) {
    if (type === "date" && row[key] instanceof Date) {
      const d = row[key];
      row[key] = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
  }
  return row;
}

router.get("/:resource", asyncHandler(async (req, res) => {
  const spec = getSpec(req.params.resource);
  const rows = await query(`select * from ${spec.table} order by ${orderClause(spec)}`);
  res.json(rows.rows.map((row) => normalizeDates(spec, row)));
}));

router.post("/:resource", asyncHandler(async (req, res) => {
  const resource = req.params.resource;
  const spec = getSpec(resource);
  const values = readFields(spec, req.body, { partial: false });

  if (hasSort(spec.fields) && !("sort_order" in values)) {
    const next = await query(`select coalesce(max(sort_order),0)+1 as next from ${spec.table}`);
    values.sort_order = next.rows[0].next;
  }
  if (resource === "gallery-photos") {
    if (!values.thumb_url) throw new HttpError(400, "A thumbnail image is required.");
    if (!values.large_url) values.large_url = values.thumb_url;
  }

  const keys = Object.keys(values);
  if (!keys.length) throw new HttpError(400, "No fields provided.");
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
  try {
    const result = await query(
      `insert into ${spec.table} (${keys.join(", ")}) values (${placeholders}) returning *`,
      Object.values(values)
    );
    const row = normalizeDates(spec, result.rows[0]);
    await logActivity(req.admin.id, "create", resource, row.id, `Added ${spec.label.toLowerCase()} “${spec.desc(row)}”`);
    res.status(201).json(row);
  } catch (err) {
    throw friendlyDbError(err);
  }
}));

router.put("/:resource/:id", asyncHandler(async (req, res) => {
  const resource = req.params.resource;
  const spec = getSpec(resource);
  const id = toId(req.params.id);
  const existing = await query(`select * from ${spec.table} where id = $1`, [id]);
  if (!existing.rowCount) throw new HttpError(404, `${spec.label} not found.`);

  const values = readFields(spec, req.body, { partial: true });
  if (resource === "gallery-photos" && "large_url" in values && !values.large_url) {
    values.large_url = values.thumb_url || existing.rows[0].thumb_url;
  }
  const keys = Object.keys(values);
  if (!keys.length) throw new HttpError(400, "No changes provided.");

  const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
  try {
    const result = await query(
      `update ${spec.table} set ${sets} where id = $${keys.length + 1} returning *`,
      [...Object.values(values), id]
    );
    const row = normalizeDates(spec, result.rows[0]);
    await logActivity(req.admin.id, "update", resource, row.id, `Updated ${spec.label.toLowerCase()} “${spec.desc(row)}”`);
    res.json(row);
  } catch (err) {
    throw friendlyDbError(err);
  }
}));

router.delete("/:resource/:id", asyncHandler(async (req, res) => {
  const resource = req.params.resource;
  const spec = getSpec(resource);
  const id = toId(req.params.id);
  try {
    const result = await query(`delete from ${spec.table} where id = $1 returning *`, [id]);
    if (!result.rowCount) throw new HttpError(404, `${spec.label} not found.`);
    const row = result.rows[0];
    await logActivity(req.admin.id, "delete", resource, id, `Deleted ${spec.label.toLowerCase()} “${spec.desc(row)}”`);
    res.json({ ok: true });
  } catch (err) {
    /* 23503 = foreign_key_violation, 23001 = restrict_violation (ON DELETE RESTRICT) */
    if (err.code === "23503" || err.code === "23001") {
      throw new HttpError(409, "This item is still used by other content (for example signals in this category). Move or delete those items first.");
    }
    throw err;
  }
}));

export default router;
