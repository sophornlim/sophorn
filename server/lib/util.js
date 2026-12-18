import { query } from "../db.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function toId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isFinite(id) || id <= 0) throw new HttpError(400, "Invalid id");
  return id;
}

export async function logActivity(adminId, action, entity = "", entityId = "", summary = "") {
  try {
    await query(
      `insert into activity_log (admin_id, action, entity, entity_id, summary)
       values ($1, $2, $3, $4, $5)`,
      [adminId || null, action, String(entity || ""), String(entityId || ""), String(summary || "").slice(0, 500)]
    );
  } catch (err) {
    console.error("[activity] failed to log:", err.message);
  }
}

function pickLocalized(pair, lang) {
  if (lang === "km" && typeof pair.km === "string" && pair.km.trim() !== "") return pair.km;
  return pair.en;
}

/**
 * Convert bilingual ({ key_en, key_km }) objects/rows into single-language
 * objects ({ key }) for the requested language. Falls back to English when a
 * Khmer value is empty.
 */
export function localize(value, lang = "en") {
  if (Array.isArray(value)) return value.map((v) => localize(v, lang));
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.endsWith("_en")) {
        const base = key.slice(0, -3);
        const kmVal = value[`${base}_km`];
        if (typeof val === "string" && typeof kmVal === "string") {
          out[base] = pickLocalized({ en: val, km: kmVal }, lang);
        } else {
          out[base] = localize(val, lang);
        }
      } else if (key.endsWith("_km")) {
        continue;
      } else {
        out[key] = localize(val, lang);
      }
    }
    return out;
  }
  return value;
}
