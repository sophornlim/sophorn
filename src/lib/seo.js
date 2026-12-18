import { useEffect } from "react";

function setMeta(attr, key, content) {
  if (content === undefined || content === null) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content === "") {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(text) {
  let el = document.getElementById("sl-jsonld");
  if (!text) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "sl-jsonld";
    document.head.appendChild(el);
  }
  el.textContent = text;
}

/** Keep document title, meta description, Open Graph, Twitter and JSON-LD in sync with the active page. */
export function useSeo(seo) {
  const key = JSON.stringify(seo);
  useEffect(() => {
    const s = JSON.parse(key);
    document.title = s.title || "";
    setMeta("name", "description", s.description || "");
    setCanonical(s.canonical || "");
    setMeta("property", "og:type", s.ogType || "website");
    setMeta("property", "og:site_name", "Sophorn Lim");
    setMeta("property", "og:title", s.ogTitle || s.title || "");
    setMeta("property", "og:description", s.ogDescription ?? s.description ?? "");
    setMeta("property", "og:url", s.ogUrl || s.canonical || "");
    setMeta("property", "og:image", s.ogImage || "");
    setMeta("property", "og:image:width", s.ogImageWidth || "");
    setMeta("property", "og:image:height", s.ogImageHeight || "");
    setMeta("property", "og:image:alt", s.ogImageAlt || "");
    setMeta("property", "og:locale", s.ogLocale || "en_US");
    setMeta("property", "og:locale:alternate", s.ogLocaleAlt || "km_KH");
    setMeta("name", "twitter:card", s.twitterCard || "summary");
    setMeta("name", "twitter:title", s.twitterTitle || s.title || "");
    setMeta("name", "twitter:description", s.twitterDescription ?? s.description ?? "");
    setMeta("name", "twitter:image", s.twitterImage || s.ogImage || "");
    setJsonLd(s.jsonLd || "");
  }, [key]);
}
