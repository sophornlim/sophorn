import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(ROOT_DIR, ".env") });

if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL in .env — copy .env.example to .env and configure it.");
  process.exit(1);
}

const useSsl = process.env.DATABASE_SSL !== "false";

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: true } : false,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000,
});

pool.on("error", (err) => {
  console.error("[db] unexpected idle client error:", err.message);
});

export function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try { await client.query("ROLLBACK"); } catch (_) { /* ignore */ }
    throw err;
  } finally {
    client.release();
  }
}

/** Hide the database password if a connection error is ever logged. */
export function safeDbError(err) {
  const raw = err && err.message ? err.message : String(err);
  return raw.replace(/postgres(ql)?:\/\/[^@\s]+@/gi, "postgresql://***@");
}
