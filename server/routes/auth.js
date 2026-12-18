import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { query } from "../db.js";
import {
  COOKIE_NAME, hashToken, publicAdmin, createSession, clearSession,
  requireAuth, requireAjax, cookieSecure,
} from "../lib/auth.js";
import { asyncHandler, HttpError, logActivity } from "../lib/util.js";

const router = Router();

/* A real bcrypt hash used to keep login timing similar for unknown usernames. */
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing-only", 12);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_req, res) => {
    res.status(429).json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." });
  },
});

router.post("/login", requireAjax, loginLimiter, asyncHandler(async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  if (!username || !password) throw new HttpError(400, "Username and password are required.");

  const result = await query("select * from admins where username = $1", [username]);
  const admin = result.rows[0];
  const ok = bcrypt.compareSync(password, admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, "Invalid username or password.");

  await query("delete from admin_sessions where expires_at < now()");
  await createSession(admin.id, req, res);
  const updated = await query(
    "update admins set last_login_at = now() where id = $1 returning id, username, display_name, last_login_at, created_at",
    [admin.id]
  );
  await logActivity(admin.id, "login", "admin", admin.id, "Signed in to the admin panel");
  res.json({ admin: publicAdmin(updated.rows[0]) });
}));

router.post("/logout", requireAjax, asyncHandler(async (req, res) => {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  if (token) {
    const row = await query(
      `select a.id from admin_sessions s join admins a on a.id = s.admin_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [hashToken(token)]
    );
    if (row.rowCount) await logActivity(row.rows[0].id, "logout", "admin", row.rows[0].id, "Signed out");
  }
  await clearSession(req, res);
  res.json({ ok: true });
}));

router.get("/me", requireAuth, (req, res) => {
  res.json({ admin: req.admin });
});

router.put("/account/profile", requireAuth, requireAjax, asyncHandler(async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const displayName = String(req.body?.display_name || "").trim().slice(0, 80);
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    throw new HttpError(400, "Username must be 3–40 characters (letters, numbers, dot, dash, underscore).");
  }
  try {
    const result = await query(
      "update admins set username = $1, display_name = $2 where id = $3 returning id, username, display_name, last_login_at, created_at",
      [username, displayName, req.admin.id]
    );
    await logActivity(req.admin.id, "update", "account", req.admin.id, "Updated account profile");
    res.json({ admin: publicAdmin(result.rows[0]) });
  } catch (err) {
    if (err.code === "23505") throw new HttpError(409, "That username is already taken.");
    throw err;
  }
}));

router.post("/account/password", requireAuth, requireAjax, asyncHandler(async (req, res) => {
  const current = String(req.body?.current_password || "");
  const next = String(req.body?.new_password || "");
  if (next.length < 8) throw new HttpError(400, "New password must be at least 8 characters long.");
  if (next.length > 200) throw new HttpError(400, "New password is too long.");

  const result = await query("select password_hash from admins where id = $1", [req.admin.id]);
  if (!result.rowCount || !bcrypt.compareSync(current, result.rows[0].password_hash)) {
    throw new HttpError(400, "Current password is incorrect.");
  }
  const hash = bcrypt.hashSync(next, 12);
  await query("update admins set password_hash = $1 where id = $2", [hash, req.admin.id]);
  /* keep the current session, sign out all other devices */
  await query("delete from admin_sessions where admin_id = $1 and token_hash <> $2", [
    req.admin.id, req.sessionTokenHash,
  ]);
  await logActivity(req.admin.id, "update", "account", req.admin.id, "Changed password");
  res.json({ ok: true });
}));

export { cookieSecure };
export default router;
