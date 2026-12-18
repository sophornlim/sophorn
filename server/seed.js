/*
 * Applies server/schema.sql and seeds the database with the current site content
 * (server/data/seed-content.json).
 *
 *   npm run seed          create schema + seed if empty + ensure admin exists
 *   npm run seed:force    create schema + replace all site content with the seed
 *   node server/seed.js --reset-admin   also reset the admin password from .env
 */
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { pool, query, ROOT_DIR, safeDbError } from "./db.js";

const args = new Set(process.argv.slice(2));
const FORCE = args.has("--force");
const RESET_ADMIN = args.has("--reset-admin");

const CONTENT_TABLES = [
  "experience_bullets",
  "experiences",
  "summary_facts",
  "summary_stats",
  "education",
  "certifications",
  "skills",
  "skill_groups",
  "languages",
  "referees",
  "achievements",
  "gallery_photos",
  "signals",
  "signal_categories",
  "site_settings",
];

async function ensureAdmin() {
  const username = (process.env.ADMIN_USERNAME || "admin").trim();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password || password.length < 8) {
    throw new Error("ADMIN_PASSWORD in .env must be at least 8 characters long.");
  }
  const displayName = "Sophorn Lim";
  const existing = await query("select id, username from admins where username = $1", [username]);

  if (existing.rowCount === 0) {
    const hash = bcrypt.hashSync(password, 12);
    await query(
      "insert into admins (username, password_hash, display_name) values ($1, $2, $3)",
      [username, hash, displayName]
    );
    console.log(`Admin account created  →  username: ${username}   password: see ADMIN_PASSWORD in .env`);
  } else if (RESET_ADMIN) {
    const hash = bcrypt.hashSync(password, 12);
    await query("update admins set password_hash = $1 where id = $2", [hash, existing.rows[0].id]);
    await query("delete from admin_sessions where admin_id = $1", [existing.rows[0].id]);
    console.log(`Admin password reset   →  username: ${username} (password from .env)`);
  } else {
    console.log(`Admin account already exists (${username}) — leaving password unchanged.`);
  }
}

async function seedContent(client) {
  const seed = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, "server", "data", "seed-content.json"), "utf8")
  );

  let truncated = false;
  async function ensureClean() {
    if (truncated) return;
    await client.query(`truncate table ${CONTENT_TABLES.join(", ")} restart identity cascade`);
    truncated = true;
  }

  if (FORCE) await ensureClean();

  /* settings */
  for (const [key, value] of Object.entries(seed.settings)) {
    await client.query(
      `insert into site_settings (key, value) values ($1, $2::jsonb)
       on conflict (key) do update set value = excluded.value`,
      [key, JSON.stringify(value)]
    );
  }

  /* summary facts */
  for (const f of seed.summary_facts) {
    await client.query(
      `insert into summary_facts (label_en, label_km, value_en, value_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6)`,
      [f.label_en, f.label_km, f.value_en, f.value_km, f.sort_order, f.is_visible]
    );
  }

  /* summary stats */
  for (const s of seed.summary_stats) {
    await client.query(
      `insert into summary_stats (figure_en, figure_km, label_en, label_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6)`,
      [s.figure_en, s.figure_km, s.label_en, s.label_km, s.sort_order, s.is_visible]
    );
  }

  /* experiences + bullets */
  for (const e of seed.experiences) {
    const res = await client.query(
      `insert into experiences
         (date_range_en, date_range_km, title_en, title_km, org_en, org_km,
          is_featured, is_wide, is_visible, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [
        e.date_range_en, e.date_range_km, e.title_en, e.title_km, e.org_en, e.org_km,
        e.is_featured, e.is_wide, e.is_visible, e.sort_order,
      ]
    );
    const expId = res.rows[0].id;
    for (const b of e.bullets) {
      await client.query(
        `insert into experience_bullets (experience_id, text_en, text_km, sort_order)
         values ($1,$2,$3,$4)`,
        [expId, b.text_en, b.text_km, b.sort_order]
      );
    }
  }

  /* education */
  for (const row of seed.education) {
    await client.query(
      `insert into education
         (period_en, period_km, degree_en, degree_km, school_en, school_km,
          location_en, location_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        row.period_en, row.period_km, row.degree_en, row.degree_km, row.school_en, row.school_km,
        row.location_en, row.location_km, row.sort_order, row.is_visible,
      ]
    );
  }

  /* certifications */
  for (const row of seed.certifications) {
    await client.query(
      `insert into certifications (title_en, title_km, category_en, category_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6)`,
      [row.title_en, row.title_km, row.category_en, row.category_km, row.sort_order, row.is_visible]
    );
  }

  /* skill groups + skills */
  for (const g of seed.skill_groups) {
    const res = await client.query(
      `insert into skill_groups (title_en, title_km, sort_order, is_visible)
       values ($1,$2,$3,$4) returning id`,
      [g.title_en, g.title_km, g.sort_order, g.is_visible]
    );
    const groupId = res.rows[0].id;
    for (const it of g.items) {
      await client.query(
        `insert into skills (group_id, name_en, name_km, sort_order) values ($1,$2,$3,$4)`,
        [groupId, it.name_en, it.name_km, it.sort_order]
      );
    }
  }

  /* languages */
  for (const row of seed.languages) {
    await client.query(
      `insert into languages (name_en, name_km, level_en, level_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6)`,
      [row.name_en, row.name_km, row.level_en, row.level_km, row.sort_order, row.is_visible]
    );
  }

  /* referees */
  for (const row of seed.references) {
    await client.query(
      `insert into referees
         (initials, name_en, name_km, title_en, title_km, org_en, org_km, phone, email,
          sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        row.initials, row.name_en, row.name_km, row.title_en, row.title_km, row.org_en, row.org_km,
        row.phone, row.email, row.sort_order, row.is_visible,
      ]
    );
  }

  /* achievements */
  for (const row of seed.achievements) {
    await client.query(
      `insert into achievements
         (tag_en, tag_km, title_en, title_km, description_en, description_km, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        row.tag_en, row.tag_km, row.title_en, row.title_km, row.description_en, row.description_km,
        row.sort_order, row.is_visible,
      ]
    );
  }

  /* gallery */
  for (const row of seed.gallery_photos) {
    await client.query(
      `insert into gallery_photos
         (thumb_url, large_url, alt_en, alt_km, caption_en, caption_km, taken_on,
          sort_order, is_visible, show_in_coverflow)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        row.thumb_url, row.large_url, row.alt_en, row.alt_km, row.caption_en, row.caption_km,
        row.taken_on || null, row.sort_order, row.is_visible, row.show_in_coverflow,
      ]
    );
  }

  /* signal categories + signals */
  for (const c of seed.signal_categories) {
    await client.query(
      `insert into signal_categories (slug, label_en, label_km, sort_order) values ($1,$2,$3,$4)`,
      [c.slug, c.label_en, c.label_km, c.sort_order]
    );
  }
  for (const row of seed.signals) {
    await client.query(
      `insert into signals
         (category_slug, tag_en, tag_km, meta_en, meta_km, title_en, title_km, body_en, body_km,
          link_label_en, link_label_km, link_url, hue, sort_order, is_visible)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        row.category_slug, row.tag_en, row.tag_km, row.meta_en, row.meta_km, row.title_en, row.title_km,
        row.body_en, row.body_km, row.link_label_en, row.link_label_km, row.link_url, row.hue,
        row.sort_order, row.is_visible,
      ]
    );
  }

  return {
    settings: Object.keys(seed.settings).length,
    facts: seed.summary_facts.length,
    stats: seed.summary_stats.length,
    experiences: seed.experiences.length,
    education: seed.education.length,
    certifications: seed.certifications.length,
    skillGroups: seed.skill_groups.length,
    languages: seed.languages.length,
    referees: seed.references.length,
    achievements: seed.achievements.length,
    gallery: seed.gallery_photos.length,
    categories: seed.signal_categories.length,
    signals: seed.signals.length,
  };
}

async function main() {
  console.log("→ Applying schema…");
  const schema = fs.readFileSync(path.join(ROOT_DIR, "server", "schema.sql"), "utf8");
  await pool.query(schema);
  console.log("  schema ready.");

  const existing = await query(
    "select (select count(*) from site_settings) as settings, (select count(*) from experiences) as experiences"
  );
  const hasContent =
    Number(existing.rows[0].settings) > 0 || Number(existing.rows[0].experiences) > 0;

  if (!hasContent || FORCE) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const counts = await seedContent(client);
      await client.query("COMMIT");
      console.log("→ Content seeded:");
      console.log(
        "  " +
          Object.entries(counts)
            .map(([k, v]) => `${k}: ${v}`)
            .join("  |  ")
      );
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } else {
    console.log("→ Content already present — skipping seed (use `npm run seed:force` to replace it).");
  }

  await ensureAdmin();
  console.log("\nDone.");
}

main()
  .catch((err) => {
    console.error("\nSeed failed:", safeDbError(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
