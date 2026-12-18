/* Pure content helpers shared by the public React pages. */

export const STORE = "sl-lang";

export function pad2(n) {
  return String(n).padStart(2, "0");
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_KM = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];

export function dateText(iso, lang) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const month = parseInt(m[2], 10) - 1;
  const day = parseInt(m[3], 10);
  if (lang === "km") return `${day} ${MONTHS_KM[month] || ""} ${m[1]}`;
  return `${pad2(day)} ${MONTHS_EN[month] || ""} ${m[1]}`;
}

/** Reject dangerous URL schemes (javascript:, data:, ...) coming from CMS fields. */
export function safeUrl(raw, fallback = "#") {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  const scheme = s.match(/^([a-z][a-z0-9+.-]*):/i);
  if (scheme && !/^(https?|mailto|tel)$/i.test(scheme[1])) return fallback;
  return s;
}

/** Asset URLs in the CMS are stored relative (Photos/…, uploads/…); make them root-relative. */
export function assetUrl(raw, fallback = "") {
  const u = safeUrl(raw, fallback || "");
  if (!u) return fallback || "";
  if (/^(https?:|data:|\/|#)/i.test(u)) return u;
  return "/" + u;
}

export function telHref(phone) {
  const raw = String(phone || "").trim();
  const digits = raw.replace(/[^\d+]/g, "");
  if (/^0\d{8,}$/.test(digits.replace(/\+/g, ""))) return "tel:+855" + digits.replace(/^0/, "");
  return "tel:" + digits.replace(/[^\d+]/g, "");
}

export function mailtoHref(email) {
  const e = String(email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "";
  return "mailto:" + e;
}

export function initialsFrom(name, initials) {
  const given = String(initials || "").trim();
  if (given) return given.slice(0, 3).toUpperCase();
  const words = String(name || "").replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "•";
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0] || "").join("");
  return (letters || "•").toUpperCase();
}

export function splitLinkedEyebrow(text) {
  const value = String(text || "");
  const cut = value.indexOf(" · ");
  if (cut > 0) return { linked: value.slice(0, cut), rest: value.slice(cut) };
  return { linked: "", rest: value };
}

export function countLabel(n, one, many, suffix, lang) {
  if (lang === "km") return n + " " + suffix;
  return n + " " + (n === 1 ? one : many);
}

export function normalizeBase(base) {
  return String(base || "").trim().replace(/\/+$/, "");
}

export function absoluteUrl(base, maybePath) {
  const p = String(maybePath || "").trim();
  if (!p) return "";
  if (/^https?:\/\//i.test(p)) return p;
  const b = normalizeBase(base);
  const clean = p.replace(/^\/+/, "");
  return b ? `${b}/${clean}` : clean;
}

export function localePair(lang) {
  return lang === "km" ? { og_locale: "km_KH", og_locale_alt: "en_US" } : { og_locale: "en_US", og_locale_alt: "km_KH" };
}

function stripEmpty(value) {
  if (Array.isArray(value)) return value.map(stripEmpty).filter((v) => v !== undefined);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const cleaned = stripEmpty(v);
      if (cleaned === undefined || cleaned === "" || (Array.isArray(cleaned) && cleaned.length === 0)) continue;
      out[k] = cleaned;
    }
    return out;
  }
  return value;
}

export function buildJsonLd(content, base) {
  const { seo, profile, hero } = content.settings;
  const featured = content.experiences.find((e) => e.is_featured) || content.experiences[0];
  const phoneDigits = String(profile.phone1 || "").replace(/[^\d+]/g, "");
  const tel = /^0\d+$/.test(phoneDigits) ? "+855" + phoneDigits.slice(1) : phoneDigits;

  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name || "Sophorn Lim",
    jobTitle: featured ? featured.title : profile.role || "",
    description: seo.description || hero.lede || "",
    image: absoluteUrl(base, seo.og_image || "logo/logo.png"),
    email: profile.email ? `mailto:${profile.email}` : "",
    telephone: tel,
    address: { "@type": "PostalAddress", addressLocality: profile.location || "", addressCountry: "KH" },
    worksFor: featured && featured.org ? { "@type": "Organization", name: String(featured.org).split(" · ")[0] } : undefined,
    alumniOf: content.education.filter((e) => e.school).map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
    knowsLanguage: content.skills.languages.filter((l) => l.name).map((l) => ({ "@type": "Language", name: l.name })),
    knowsAbout: Array.from(new Set(content.skills.groups.flatMap((g) => g.items.map((it) => it.name)).filter(Boolean))),
    hasCredential: content.certifications.filter((c) => c.title).map((c) => ({ "@type": "EducationalOccupationalCredential", name: c.title })),
  };

  return JSON.stringify(stripEmpty(data), null, 2).replace(/<\//g, "<\\/");
}

/* ---------------- language resolution ---------------- */

export function readLangCookie() {
  try {
    const m = document.cookie.match(/(?:^|;\s*)sl-lang=(km|en)(?:;|$)/);
    return m ? m[1] : "";
  } catch (_) {
    return "";
  }
}

export function writeLangCookie(value) {
  try {
    document.cookie = `sl-lang=${value}; path=/; max-age=31536000; SameSite=Lax`;
  } catch (_) {}
}

export function resolveLang() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "km" || q === "en") return q;
  } catch (_) {}
  const cookie = readLangCookie();
  if (cookie === "km" || cookie === "en") return cookie;
  try {
    const stored = localStorage.getItem(STORE);
    if (stored === "km" || stored === "en") return stored;
  } catch (_) {}
  return "en";
}

/** Persist an explicit ?lang= choice the same way the legacy server did. */
export function rememberQueryLang(lang) {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q !== "km" && q !== "en") return;
    try { localStorage.setItem(STORE, q); } catch (_) {}
    if (readLangCookie() !== q) writeLangCookie(q);
  } catch (_) {}
}
