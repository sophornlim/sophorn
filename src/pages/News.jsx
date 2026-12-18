import { useMemo, useRef, useState } from "react";
import SiteFooter from "../components/SiteFooter.jsx";
import { SplitHeading } from "../components/Typography.jsx";
import { useSeo } from "../lib/seo.js";
import { useReveal } from "../lib/motion.js";
import { absoluteUrl, countLabel, localePair, normalizeBase, pad2, safeUrl } from "../lib/content.js";

const EYEBROW = "eyebrow m-0 mb-4 font-display text-[.78rem] font-medium uppercase tracking-[.14em] text-[var(--brassd)]";
const CHIP =
  "chip cursor-pointer rounded-full border border-black/15 bg-white/55 px-[.95rem] py-2 text-[.87rem] font-medium text-[var(--steel)] transition duration-200 hover:-translate-y-px hover:border-black/30 hover:text-[var(--bone)] aria-pressed:border-[var(--bone)] aria-pressed:bg-[var(--bone)] aria-pressed:text-white";

export default function News({ content, lang, t }) {
  const mainRef = useRef(null);
  const [filter, setFilter] = useState("all");

  const { seo, profile, sections } = content.settings;
  const base = normalizeBase(seo.canonical_base);
  const title = seo.news_title || (lang === "km" ? "Sophorn Lim – ព័ត៌មាន" : "Sophorn Lim – News");
  const description = seo.news_description || sections?.news?.subtitle || "";
  const canonical = base ? `${base}/news.html` : "news.html";
  const ogImage = absoluteUrl(base, seo.og_image || "logo/logo.png");
  const { og_locale, og_locale_alt } = localePair(lang);

  useSeo({
    title,
    description,
    canonical,
    ogType: "website",
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonical,
    ogImage,
    ogImageWidth: "256",
    ogImageHeight: "256",
    ogImageAlt: `${profile.name || "Sophorn Lim"} emblem logo`,
    ogLocale: og_locale,
    ogLocaleAlt: og_locale_alt,
    twitterCard: "summary",
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: ogImage,
  });

  useReveal(mainRef, [content, lang]);

  const items = content.signals?.items || [];
  const categories = content.signals?.categories || [];
  const visibleCount = useMemo(
    () => items.filter((s) => filter === "all" || s.category_slug === filter).length,
    [items, filter]
  );
  const countText = countLabel(visibleCount, "signal", "signals", "សញ្ញា", lang);
  const n = sections?.news || {};

  return (
    <main ref={mainRef}>
      <section className="sec frontier pt-[clamp(7rem,12vh,9rem)] max-[960px]:pt-[calc(env(safe-area-inset-top,0px)+9.6rem)]" id="news">
        <div className="wrap full">
          <p className={EYEBROW}>{n.eyebrow || ""}</p>
          <SplitHeading text={n.title} />
          <p className="sub rv">{n.subtitle || ""}</p>

          <div className="filters rv mt-7 flex flex-wrap items-center gap-2" role="group" aria-label={t("Filter signals")}>
            <button className={CHIP} type="button" data-f="all" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              {t("All")}
            </button>
            {categories.map((c) => (
              <button key={c.slug} className={CHIP} type="button" data-f={c.slug} aria-pressed={filter === c.slug} onClick={() => setFilter(c.slug)}>
                {c.label || c.slug}
              </button>
            ))}
            <span className="fcount ml-auto text-[.85rem] text-[var(--steel)] max-[560px]:ml-0 max-[560px]:basis-full" id="fcount">
              {countText}
            </span>
          </div>

          <div className="grid rv mt-6 grid grid-cols-3 gap-[1.15rem] max-[960px]:grid-cols-2 max-[560px]:grid-cols-1" id="signals">
            {items.map((s, i) => {
              const hue = Math.min(360, Math.max(0, parseInt(s.hue, 10) || 210));
              const show = filter === "all" || s.category_slug === filter;
              return (
                <article
                  key={s.id ?? i}
                  className="card flex flex-col overflow-hidden rounded-[1.15rem] border border-[var(--line)] bg-white/75 transition duration-250 hover:-translate-y-1 hover:border-black/25 hover:shadow-[0_18px_44px_-28px_rgba(0,0,0,.38)]"
                  data-cat={s.category_slug}
                  style={{ "--h": String(hue) }}
                  hidden={!show}
                >
                  <div className="art">
                    <span className="tag">{s.tag || ""}</span>
                    <span className="orb" />
                    <span className="num">{pad2(i + 1)}</span>
                  </div>
                  <div className="card-body flex flex-1 flex-col px-[1.2rem] pt-[1.1rem] pb-[1.2rem]">
                    <p className="meta m-0 mb-[.45rem] text-[.78rem] text-[var(--steel)]">{s.meta || ""}</p>
                    <h3 className="m-0 mb-2 font-display text-[1.15rem]/[1.22] font-medium tracking-[-.015em]">{s.title}</h3>
                    <p className="m-0 mb-2 text-[.94rem]/[1.5] text-[var(--steel)]">{s.body}</p>
                    <a
                      className="card-link mt-auto inline-flex items-center gap-[.4rem] pt-4 text-[.9rem] font-medium text-[var(--brassd)] no-underline [&_span]:transition-transform hover:[&_span]:translate-x-[3px]"
                      href={safeUrl(s.link_url, "#news")}
                    >
                      {s.link_label || ""} <span aria-hidden="true">→</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="disclaimer rv m-0 mt-6 max-w-[42rem] text-[.8rem] text-[var(--steel)]">{n.disclaimer || ""}</p>
        </div>
      </section>

      <SiteFooter content={content} homePrefix="index.html" t={t} />
    </main>
  );
}
