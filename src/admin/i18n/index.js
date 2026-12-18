/* Admin panel language helper.
   The KM dictionary translates admin UI strings only — editor content is left
   alone, because it is not in the dictionary. Switching the language reloads
   the page with ?lang= so the shell and every view render translated. */
import { KM } from "./km.js";

const KEY = "admin-lang";

export function getAdminLang() {
  let lang = "en";
  try { lang = localStorage.getItem(KEY) || "en"; } catch (_) { /* storage unavailable */ }
  const param = new URLSearchParams(location.search).get("lang");
  if (param === "km" || param === "en") lang = param;
  return lang === "km" ? "km" : "en";
}

export function adminLangSwitch(next) {
  const lang = next === "km" ? "km" : "en";
  try { localStorage.setItem(KEY, lang); } catch (_) { /* storage unavailable */ }
  const url = new URL(location.href);
  if (lang === "en") url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  url.hash = location.hash;
  location.href = url.href;
}

export function initAdminLang() {
  const lang = getAdminLang();
  document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, lang); } catch (_) { /* storage unavailable */ }
  return lang;
}

export const adminLang = initAdminLang();

const dict = adminLang === "km" ? KM : null;

/** Translate an admin UI string, falling back to the English source text. */
export function t(key) {
  if (key === null || key === undefined) return "";
  const text = String(key);
  if (!dict) return text;
  const normKey = text.replace(/\s+/g, " ").trim();
  if (!normKey) return text;
  return Object.prototype.hasOwnProperty.call(dict, normKey) ? dict[normKey] : text;
}
