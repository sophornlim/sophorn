import { useEffect, useMemo, useRef, useState } from "react";
import SiteFooter from "../components/SiteFooter.jsx";
import { SplitHeading } from "../components/Typography.jsx";
import { useSeo } from "../lib/seo.js";
import { useReveal } from "../lib/motion.js";
import { absoluteUrl, assetUrl, dateText, localePair, normalizeBase, pad2 } from "../lib/content.js";

const EYEBROW = "eyebrow m-0 mb-4 font-display text-[.78rem] font-medium uppercase tracking-[.14em] text-[var(--brassd)]";
const CHIP =
  "chip cursor-pointer rounded-full border border-black/15 bg-white/55 px-[.95rem] py-2 text-[.87rem] font-medium text-[var(--steel)] transition duration-200 hover:-translate-y-px hover:border-black/30 hover:text-[var(--bone)] aria-pressed:border-[var(--bone)] aria-pressed:bg-[var(--bone)] aria-pressed:text-white";

function yearOf(p) {
  return p.taken_on ? String(p.taken_on).slice(0, 4) : "undated";
}

export default function Gallery({ content, lang, t }) {
  const mainRef = useRef(null);
  const gridRef = useRef(null);
  const lbRef = useRef(null);
  const lastBtnRef = useRef(null);
  const [filter, setFilter] = useState("all");
  const [lb, setLb] = useState(null); // { queue: number[], at: number }

  const { seo, profile, sections } = content.settings;
  const photos = content.gallery || [];
  const base = normalizeBase(seo.canonical_base);
  const firstPhoto = photos[0];
  const ogImage = absoluteUrl(base, firstPhoto ? firstPhoto.large_url || firstPhoto.thumb_url : seo.og_image || "logo/logo.png");
  const title = seo.gallery_title || (lang === "km" ? "Sophorn Lim – វិចិត្រសាល" : "Sophorn Lim – Gallery");
  const description = seo.gallery_description || sections?.gallery?.subtitle || "";
  const canonical = base ? `${base}/gallery.html` : "gallery.html";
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
    ogImageAlt: firstPhoto ? firstPhoto.alt || "Field photograph" : `${profile.name || "Sophorn Lim"} emblem logo`,
    ogLocale: og_locale,
    ogLocaleAlt: og_locale_alt,
    twitterCard: "summary_large_image",
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: ogImage,
  });

  useReveal(mainRef, [content, lang]);

  const years = useMemo(() => {
    return Array.from(new Set(photos.filter((p) => p.taken_on).map((p) => String(p.taken_on).slice(0, 4)))).sort((a, b) => b.localeCompare(a));
  }, [photos]);
  const hasUndated = photos.some((p) => !p.taken_on);

  const prepared = useMemo(
    () =>
      photos.map((p, i) => {
        const thumb = assetUrl(p.thumb_url || p.large_url, "");
        const large = assetUrl(p.large_url || p.thumb_url, thumb);
        const dateStr = p.taken_on ? dateText(p.taken_on, lang) : "";
        const alt = p.alt || p.caption || dateStr || "Photograph";
        return {
          i,
          year: yearOf(p),
          taken_on: p.taken_on,
          dateStr,
          alt,
          thumb,
          large,
          capText: p.taken_on ? dateStr : p.caption || p.alt || "",
          capIsDate: !!p.taken_on,
        };
      }),
    [photos, lang]
  );

  const visible = prepared.filter((p) => filter === "all" || p.year === filter);
  const visibleCount = visible.length;

  const loadAt = (queue, at) => {
    const idx = queue[at];
    if (idx === undefined) return;
    const btn = gridRef.current ? gridRef.current.querySelector(`figure[data-index="${idx}"] .gal-btn`) : null;
    if (btn) lastBtnRef.current = btn;
    setLb({ queue, at });
  };

  const openAt = (origIndex) => {
    const queue = visible.map((p) => p.i);
    const at = queue.indexOf(origIndex);
    if (at < 0) return;
    loadAt(queue, at);
  };

  useEffect(() => {
    const dlg = lbRef.current;
    if (lb && dlg && !dlg.open) dlg.showModal();
  }, [lb]);

  const current = lb ? prepared[lb.queue[lb.at]] : null;
  const posText = lb ? t("Photo {n} of {t}").replace("{n}", String(lb.at + 1)).replace("{t}", String(lb.queue.length)) : "";

  const closeLb = () => {
    if (lbRef.current && lbRef.current.open) lbRef.current.close();
  };

  const onLbClose = () => {
    setLb(null);
    const back = lastBtnRef.current;
    lastBtnRef.current = null;
    if (back) back.focus();
  };

  const onLbKeyDown = (e) => {
    if (!lb) return;
    if (e.key === "ArrowRight" && lb.at < lb.queue.length - 1) loadAt(lb.queue, lb.at + 1);
    else if (e.key === "ArrowLeft" && lb.at > 0) loadAt(lb.queue, lb.at - 1);
  };

  const g = sections?.gallery || {};

  return (
    <main ref={mainRef}>
      <section className="sec gallery pt-[clamp(4.5rem,10vh,7rem)]" id="gallery">
        <div className="wrap full">
          <p className={EYEBROW}>{g.eyebrow || ""}</p>
          <SplitHeading text={g.title} />
          <p className="sub rv">{g.subtitle || ""}</p>

          <div className="filters rv mt-7 flex flex-wrap items-center gap-2" role="group" aria-label={t("Filter photos")}>
            <button className={CHIP} type="button" data-gal="all" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              {t("All")}
            </button>
            {years.map((y) => (
              <button key={y} className={CHIP} type="button" data-gal={y} aria-pressed={filter === y} onClick={() => setFilter(y)}>
                {y}
              </button>
            ))}
            {hasUndated ? (
              <button className={CHIP} type="button" data-gal="undated" aria-pressed={filter === "undated"} onClick={() => setFilter("undated")}>
                {t("Undated")}
              </button>
            ) : null}
          </div>

          <div className="gal-grid rv mt-6 grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4 max-[960px]:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]" id="galleryGrid" ref={gridRef}>
            {prepared.map((p) => {
              const show = filter === "all" || p.year === filter;
              return (
                <figure
                  key={p.i}
                  className="gal group m-0 overflow-hidden rounded-[1.15rem] border border-[var(--line)] bg-white/60 transition duration-250 hover:-translate-y-[3px] hover:border-black/25 hover:shadow-[0_18px_44px_-28px_rgba(0,0,0,.38)]"
                  data-year={p.year}
                  data-index={p.i}
                  hidden={!show}
                >
                  <button className="gal-btn block w-full cursor-zoom-in border-0 bg-[#eceef2] p-0 leading-none" type="button" data-large={p.large} onClick={() => openAt(p.i)}>
                    <img
                      src={p.thumb}
                      alt={p.alt}
                      loading="lazy"
                      decoding="async"
                      className="block h-44 w-full object-cover transition-transform duration-[.45s] ease-[cubic-bezier(.16,.84,.3,1)] group-hover:scale-105 group-focus-visible:scale-105 max-[960px]:h-[8.5rem]"
                    />
                  </button>
                  <figcaption className="flex items-baseline justify-between gap-2 px-[.9rem] pt-[.7rem] pb-[.75rem] text-[.8rem]/[1.45] text-[var(--steel)]">
                    <span className="gal-cap">
                      {p.capIsDate ? <time dateTime={p.taken_on}>{p.dateStr}</time> : p.capText}
                    </span>
                    <span className="gal-no hidden font-display text-[.66rem] font-semibold tracking-[.1em] text-[rgba(29,29,31,.35)]">{pad2(p.i + 1)}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <p className="gal-empty rv m-0 mt-8 text-[.9rem] text-[var(--steel)]" id="galEmpty" hidden={visibleCount !== 0}>
            {t("No photos in this group.")}
          </p>
        </div>
      </section>

      <SiteFooter content={content} homePrefix="index.html" t={t} />

      <dialog
        className="lb"
        id="lightbox"
        ref={lbRef}
        aria-label={t("Close")}
        onKeyDown={onLbKeyDown}
        onClick={(e) => {
          if (e.target === lbRef.current) closeLb();
        }}
        onClose={onLbClose}
      >
        <figure className="lb-fig">
          <img id="lbImg" src={current ? current.large : undefined} alt={current ? current.alt : ""} decoding="async" />
          <figcaption>
            <span id="lbCaption">{current ? current.capText : ""}</span>
            <span id="lbPosition">{posText}</span>
          </figcaption>
        </figure>
        <div className="lb-ctl">
          <button type="button" id="lbPrev" aria-label={t("Previous photo")} disabled={!lb || lb.at === 0} onClick={() => lb && loadAt(lb.queue, lb.at - 1)}>
            ‹
          </button>
          <button type="button" id="lbNext" aria-label={t("Next photo")} disabled={!lb || lb.at === lb.queue.length - 1} onClick={() => lb && loadAt(lb.queue, lb.at + 1)}>
            ›
          </button>
          <button type="button" id="lbClose" aria-label={t("Close")} onClick={closeLb}>
            ×
          </button>
        </div>
      </dialog>
    </main>
  );
}
