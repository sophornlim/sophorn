import { query } from "../db.js";
import { localize } from "./util.js";

const SETTING_GROUPS = ["seo", "profile", "hero", "summary", "sections", "footer", "extras"];

/**
 * Loads everything the public pages need from the database and flattens all
 * bilingual (key_en / key_km) pairs into the requested language. Missing Khmer
 * values fall back to English.
 */
export async function getContent(lang = "en") {
  const safeLang = lang === "km" ? "km" : "en";

  const [
    settingsRows, facts, stats, experiences, bullets, education, certifications,
    groups, skills, languages, referees, achievements, photos, categories, signals,
  ] = await Promise.all([
    query("select key, value from site_settings"),
    query("select * from summary_facts where is_visible order by sort_order asc, id asc"),
    query("select * from summary_stats where is_visible order by sort_order asc, id asc"),
    query("select * from experiences where is_visible order by sort_order asc, id asc"),
    query(`select b.* from experience_bullets b
           join experiences e on e.id = b.experience_id
           where e.is_visible order by b.experience_id asc, b.sort_order asc, b.id asc`),
    query("select * from education where is_visible order by sort_order asc, id asc"),
    query("select * from certifications where is_visible order by sort_order asc, id asc"),
    query("select * from skill_groups where is_visible order by sort_order asc, id asc"),
    query(`select s.* from skills s
           join skill_groups g on g.id = s.group_id
           where g.is_visible order by s.group_id asc, s.sort_order asc, s.id asc`),
    query("select * from languages where is_visible order by sort_order asc, id asc"),
    query("select * from referees where is_visible order by sort_order asc, id asc"),
    query("select * from achievements where is_visible order by sort_order asc, id asc"),
    query(`select id, thumb_url, large_url, alt_en, alt_km, caption_en, caption_km,
                  to_char(taken_on, 'YYYY-MM-DD') as taken_on, sort_order, show_in_coverflow
           from gallery_photos where is_visible order by sort_order asc, id asc`),
    query("select * from signal_categories order by sort_order asc, id asc"),
    query("select * from signals where is_visible order by sort_order asc, id asc"),
  ]);

  const settingsRaw = Object.fromEntries(SETTING_GROUPS.map((k) => [k, {}]));
  for (const row of settingsRows.rows) settingsRaw[row.key] = row.value || {};
  const settings = localize(settingsRaw, safeLang);

  const bulletsByExp = new Map();
  for (const b of bullets.rows) {
    if (!bulletsByExp.has(b.experience_id)) bulletsByExp.set(b.experience_id, []);
    bulletsByExp.get(b.experience_id).push(
      localize({ id: b.id, text_en: b.text_en, text_km: b.text_km, sort_order: b.sort_order }, safeLang)
    );
  }

  const skillsByGroup = new Map();
  for (const s of skills.rows) {
    if (!skillsByGroup.has(s.group_id)) skillsByGroup.set(s.group_id, []);
    skillsByGroup.get(s.group_id).push(localize({ id: s.id, name_en: s.name_en, name_km: s.name_km }, safeLang));
  }

  return {
    lang: safeLang,
    generatedAt: new Date().toISOString(),
    settings,
    summary: {
      facts: facts.rows.map((r) => localize(r, safeLang)),
      stats: stats.rows.map((r) => localize(r, safeLang)),
    },
    experiences: experiences.rows.map((r) => ({
      ...localize({
        id: r.id,
        date_range_en: r.date_range_en, date_range_km: r.date_range_km,
        title_en: r.title_en, title_km: r.title_km,
        org_en: r.org_en, org_km: r.org_km,
      }, safeLang),
      is_featured: r.is_featured,
      is_wide: r.is_wide,
      bullets: bulletsByExp.get(r.id) || [],
    })),
    education: education.rows.map((r) => localize(r, safeLang)),
    certifications: certifications.rows.map((r) => localize(r, safeLang)),
    skills: {
      groups: groups.rows.map((g) => ({
        ...localize({ id: g.id, title_en: g.title_en, title_km: g.title_km }, safeLang),
        items: skillsByGroup.get(g.id) || [],
      })),
      languages: languages.rows.map((r) => localize(r, safeLang)),
    },
    references: referees.rows.map((r) => localize(r, safeLang)),
    achievements: achievements.rows.map((r) => localize(r, safeLang)),
    gallery: photos.rows.map((r) => ({
      ...localize(r, safeLang),
      taken_on: r.taken_on || null,
      year: r.taken_on ? String(r.taken_on).slice(0, 4) : "undated",
      show_in_coverflow: r.show_in_coverflow,
    })),
    signals: {
      categories: categories.rows.map((r) =>
        localize({ id: r.id, slug: r.slug, label_en: r.label_en, label_km: r.label_km }, safeLang)
      ),
      items: signals.rows.map((r) => localize(r, safeLang)),
    },
  };
}

export { SETTING_GROUPS };
