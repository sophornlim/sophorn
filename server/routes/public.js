import { Router } from "express";
import { query } from "../db.js";
import { asyncHandler } from "../lib/util.js";
import { getContent } from "../lib/content.js";

const router = Router();

router.get("/health", asyncHandler(async (_req, res) => {
  const r = await query("select now() as time, current_database() as database");
  res.json({ ok: true, database: r.rows[0].database, time: r.rows[0].time });
}));

/**
 * GET /api/content?lang=en|km
 * Everything the public pages need, localized for the requested language.
 */
router.get("/content", asyncHandler(async (req, res) => {
  const lang = req.query.lang === "km" ? "km" : "en";
  const content = await getContent(lang);
  res.set("Cache-Control", "no-store");
  res.json(content);
}));

export default router;
