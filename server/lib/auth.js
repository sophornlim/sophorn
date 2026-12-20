import crypto from "node:crypto";
import { query } from "../db.js";

export const COOKIE_NAME = "sl_admin_session";

export function sessionDays() {
  const n = Number.parseInt(process.env.SESSION_DAYS || "7", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 30) : 7;
}

export function cookieSecure() {
  return process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function publicAdmin(row) {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    last_login_at: row.last_login_at || null,
    created_at: row.created_at || null,
  };
}

export async function createSession(adminId, req, res) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const days = sessionDays();
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  await query(
    `insert into admin_sessions (token_hash, admin_id, expires_at, user_agent, ip)
     values ($1, $2, $3, $4, $5)`,
    [tokenHash, adminId, expiresAt, String(req.get("user-agent") || "").slice(0, 300), String(req.ip || "").slice(0, 80)]
  );

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: days * 24 * 60 * 60 * 1000,
  });

  return tokenHash;
}

export async function clearSession(req, res) {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  if (token) {
    await query("delete from admin_sessions where token_hash = $1", [hashToken(token)]).catch(() => {});
  }
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
  });
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
    if (!token) return res.status(401).json({ error: "Not authenticated" });
    const tokenHash = hashToken(token);
    const result = await query(
      `select a.id, a.username, a.display_name, a.last_login_at, a.created_at, s.expires_at
       from admin_sessions s
       join admins a on a.id = s.admin_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [tokenHash]
    );
    if (result.rowCount === 0) {
      res.clearCookie(COOKIE_NAME, { path: "/" });
      return res.status(401).json({ error: "Session expired. Please sign in again." });
    }
    req.admin = publicAdmin(result.rows[0]);
    req.sessionTokenHash = tokenHash;
    next();
  } catch (err) {
    next(err);
  }
}

/** Reject state-changing requests that are not same-origin fetch() calls. */
export function requireAjax(req, res, next) {
  if (req.get("x-requested-with") !== "XMLHttpRequest") {
    return res.status(403).json({ error: "Missing X-Requested-With header" });
  }
  const origin = req.get("origin");
  if (!origin) {
    return res.status(403).json({ error: "Missing request origin" });
  }
  try {
    const parsed = new URL(origin);
    const expectedProtocol = req.protocol === "https" ? "https:" : "http:";
    if (parsed.origin !== `${expectedProtocol}//${req.get("host")}`) {
      return res.status(403).json({ error: "Cross-origin request blocked" });
    }
  } catch (_) {
    return res.status(403).json({ error: "Invalid origin" });
  }
  next();
}
