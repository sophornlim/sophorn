import { useEffect, useRef, useState } from "react";
import SiteFooter from "../components/SiteFooter.jsx";
import Coverflow from "../components/Coverflow.jsx";
import { SplitHeading, HeroLines } from "../components/Typography.jsx";
import { useSeo } from "../lib/seo.js";
import { useHeroIntro, useHeroTilt, useReveal } from "../lib/motion.js";
import {
  absoluteUrl,
  assetUrl,
  buildJsonLd,
  initialsFrom,
  localePair,
  mailtoHref,
  normalizeBase,
  pad2,
  safeUrl,
  splitLinkedEyebrow,
  telHref,
} from "../lib/content.js";

const EYEBROW = "eyebrow m-0 mb-4 font-display text-[.78rem] font-medium uppercase tracking-[.14em] text-[var(--brassd)]";
const ROW = "row flex flex-wrap gap-[.9rem]";

export default function Home({ content, lang, t }) {
  const mainRef = useRef(null);
  const figRef = useRef(null);
  const achDlgRef = useRef(null);
  const [achDetail, setAchDetail] = useState(null);

  const { seo, profile, hero, summary, sections, extras } = content.settings;
  const base = normalizeBase(seo.canonical_base);
  const canonical = base ? `${base}/` : "/";
  const ogImage = absoluteUrl(base, seo.og_image || "logo/logo.png");
  const { og_locale, og_locale_alt } = localePair(lang);

  useSeo({
    title: seo.title,
    description: seo.description,
    canonical,
    ogType: "profile",
    ogTitle: seo.title,
    ogDescription: seo.description,
    ogUrl: canonical,
    ogImage,
    ogImageWidth: "256",
    ogImageHeight: "256",
    ogImageAlt: `${profile.name || "Sophorn Lim"} emblem logo`,
    ogLocale: og_locale,
    ogLocaleAlt: og_locale_alt,
    twitterCard: "summary",
    twitterTitle: seo.title,
    twitterDescription: seo.description,
    twitterImage: ogImage,
    jsonLd: buildJsonLd(content, base),
  });

  useHeroIntro();
  useHeroTilt(figRef);
  useReveal(mainRef, [content, lang]);

  useEffect(() => {
    if (achDetail && achDlgRef.current && !achDlgRef.current.open) achDlgRef.current.showModal();
  }, [achDetail]);

  const sec = (name) => sections?.[name] || {};
  const portrait = assetUrl(hero.portrait_url, "/Photos/sections/Hero-portrait.webp");
  const portraitAlt = hero.portrait_alt || profile.name || "Sophorn Lim";
  const coverflow = (content.gallery || []).filter((p) => p.show_in_coverflow);
  const g = sec("homeGallery");
  const linked = splitLinkedEyebrow(g.eyebrow);

  const closeAch = () => {
    if (achDlgRef.current && achDlgRef.current.open) achDlgRef.current.close();
  };

  return (
    <main ref={mainRef}>
      {/* ================= hero ================= */}
      <section className="sec hero" id="top">
        <div className="hero-pin">
          <div className="wrap grid grid-cols-[minmax(0,38rem)_minmax(0,1fr)] items-center gap-[clamp(1.5rem,4vw,4rem)] max-[1320px]:min-[961px]:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] max-[960px]:grid-cols-1">
            <div className="hero-copy">
              <h1>
                <HeroLines line1={hero.line1} line2={hero.line2} lang={lang} />
              </h1>
              <div className="in">
                <p className={EYEBROW}>{hero.eyebrow}</p>
                <p className="lede m-0 mb-8 max-w-[32rem] text-[1.2rem] text-black">{hero.lede}</p>
                <div className={ROW}>
                  <a className="btn" href={safeUrl(hero.btn_primary_href, "#experiences")}>
                    {hero.btn_primary}
                  </a>
                  <a className="btn ghost" href={safeUrl(hero.btn_secondary_href, "#contact")}>
                    {hero.btn_secondary}
                  </a>
                </div>
              </div>
            </div>
            <div className="hero-media relative flex min-w-0 max-w-full items-center justify-end justify-self-end max-[960px]:w-full max-[960px]:justify-center max-[960px]:justify-self-center">
              <div ref={figRef} className="hero-figure">
                <img
                  id="heroImg"
                  src={portrait}
                  alt={portraitAlt}
                  width="368"
                  height="742"
                  fetchPriority="high"
                  decoding="async"
                  draggable={false}
                  onError={() => {
                    if (figRef.current) figRef.current.setAttribute("hidden", "");
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= summary ================= */}
      <section className="sec summary pt-[clamp(4.5rem,10vh,7rem)]" id="about">
        <div className="wrap full">
          <div className="sum-grid mt-10 grid grid-cols-[minmax(0,1.4fr)_minmax(17rem,.7fr)] items-start gap-[clamp(2rem,5vw,4rem)] max-[960px]:grid-cols-1">
            <div className="sum-copy rv">
              <p className={EYEBROW}>{summary.eyebrow}</p>
              <SplitHeading text={summary.title} className="mb-[1.35rem]" />
              <p className="sum-lead m-0 mb-[1.9rem] max-w-[44rem] text-[1.14rem] leading-[1.7] text-black">{summary.lead}</p>
              <div className={ROW}>
                <a className="btn" href={safeUrl(summary.btn_primary_href, "#experiences")}>
                  {summary.btn_primary}
                </a>
                <a className="btn ghost" href={safeUrl(summary.btn_secondary_href, "#references")}>
                  {summary.btn_secondary}
                </a>
              </div>
            </div>
            <aside className="sum-panel rv rounded-[1.25rem] border border-[var(--line)] bg-white/60 p-6" aria-label={t("Career highlights")}>
              <p className="sum-role m-0 mb-[1.1rem] border-b border-[var(--line)] pb-4 font-display text-[1.05rem]/[1.4] font-medium">
                {profile.name}
                <span className="block text-[.88rem] font-normal text-[var(--steel)]">{profile.role}</span>
              </p>
              <dl className="sum-facts m-0 grid gap-[.9rem]">
                {(content.summary.facts || []).map((f, i) => (
                  <div key={i} className="grid gap-[.18rem]">
                    <dt className="font-display text-[.68rem] font-semibold uppercase tracking-[.13em] text-[var(--brassd)]">{f.label}</dt>
                    <dd className="m-0 text-[.94rem] leading-[1.45]">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
          <div className="sum-stats mt-[3.25rem] grid grid-cols-6 gap-4 border-t border-[var(--line)] pt-6 max-[960px]:grid-cols-2">
            {(content.summary.stats || []).map((s, i) => (
              <div key={i} className="rv grid gap-1" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
                <b className="font-display text-[1.65rem]/[1] font-medium tracking-[-.03em]">{s.figure}</b>
                <span className="text-[.82rem]/[1.45] text-[var(--steel)]">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= experiences ================= */}
      <section className="sec experiences" id="experiences">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("experiences").eyebrow}</p>
          <SplitHeading text={sec("experiences").title} />
          <p className="sub rv">{sec("experiences").subtitle}</p>
          <ol className="jobs">
            {(content.experiences || []).map((e, i) => {
              const bullets = (e.bullets || []).filter((b) => b.text);
              const cls = ["job", "rv", e.is_featured ? "job-feature" : "", e.is_wide ? "job--wide" : ""].filter(Boolean).join(" ");
              return (
                <li key={e.id ?? i} className={cls} style={{ "--sd": `${Math.min(i, 6) * 40}ms` }}>
                  <div className="job-when">{e.date_range}</div>
                  <div>
                    <h3>{e.title}</h3>
                    <p className="job-org">{e.org}</p>
                    {bullets.length ? (
                      <ul>
                        {bullets.map((b, bi) => (
                          <li key={b.id ?? bi}>{b.text}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ================= education ================= */}
      <section className="sec education" id="education">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("education").eyebrow}</p>
          <SplitHeading text={sec("education").title} />
          <p className="sub rv">{sec("education").subtitle}</p>
          <div className="edu-grid mt-9 grid grid-cols-3 gap-[1.15rem] max-[960px]:grid-cols-1">
            {(content.education || []).map((e, i) => (
              <article key={e.id ?? i} className="edu rv flex flex-col rounded-[1.15rem] border border-[var(--line)] bg-white/60 p-[1.4rem]" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
                <p className="when m-0 mb-3 font-display text-[.7rem] font-semibold uppercase tracking-[.13em] text-[var(--brassd)]">{e.period}</p>
                <h3 className="m-0 mb-2 font-display text-[1.15rem]/[1.32] font-medium tracking-[-.015em]">{e.degree}</h3>
                <p className="school m-0 mb-[.15rem] text-[.92rem]/[1.5] font-medium text-[var(--bone)]">{e.school}</p>
                <p className="m-0 text-[.92rem]/[1.5] text-[var(--steel)]">{e.location}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= certification ================= */}
      <section className="sec certification" id="certification">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("certification").eyebrow}</p>
          <SplitHeading text={sec("certification").title} />
          <p className="sub rv">{sec("certification").subtitle}</p>
          <div className="cert-grid mt-9 grid grid-cols-2 gap-4 max-[960px]:grid-cols-1">
            {(content.certifications || []).map((c, i) => (
              <article key={c.id ?? i} className="cert rv grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-[var(--line)] bg-white/60 px-5 py-[1.15rem]" style={{ "--sd": `${Math.min(i, 6) * 50}ms` }}>
                <span className="cert-no font-display text-[1.35rem]/[1] font-medium tracking-[-.04em] text-[rgba(29,29,31,.18)]">{pad2(i + 1)}</span>
                <div>
                  <h3 className="m-0 font-display text-base/[1.4] font-medium">{c.title}</h3>
                  <p className="mt-1 mb-0 text-[.84rem] text-[var(--steel)]">{c.category}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= technical skill ================= */}
      <section className="sec skills" id="skills">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("skills").eyebrow}</p>
          <SplitHeading text={sec("skills").title} />
          <p className="sub rv">{sec("skills").subtitle}</p>
          <div className="skill-grid mt-9 grid grid-cols-2 gap-[1.15rem] max-[960px]:grid-cols-1">
            {(content.skills.groups || []).map((grp, i) => (
              <article key={grp.id ?? i} className="skill rv rounded-[1.15rem] border border-[var(--line)] bg-white/60 px-[1.4rem] py-[1.35rem]" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
                <h3 className="m-0 mb-4 font-display text-[1.1rem] font-medium tracking-[-.01em]">{grp.title}</h3>
                <div className="stack flex flex-wrap gap-2">
                  {(grp.items || []).filter((it) => it.name).map((it, ii) => (
                    <span key={it.id ?? ii} className="rounded-full border border-black/[.13] bg-[rgba(255,250,250,.88)] px-[.85rem] py-[.48rem] text-[.84rem]/[1.2] text-[var(--steel)]">
                      {it.name}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div className="split-head rv mt-[3.25rem] flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-[var(--line)] pt-8">
            <h3 className="m-0 font-display text-[clamp(1.5rem,2.6vw,2.2rem)]/[1.1]">{extras.languages_heading || ""}</h3>
            <p className="m-0 text-[.9rem] text-[var(--steel)]">{extras.languages_sub || ""}</p>
          </div>
          <div className="lang-grid mt-[1.1rem] grid grid-cols-2 gap-4 max-[960px]:grid-cols-1">
            {(content.skills.languages || []).map((l, i) => (
              <div key={l.id ?? i} className="lang rv flex items-baseline justify-between gap-4 rounded-2xl border border-[var(--line)] bg-white/55 px-[1.2rem] py-4" style={{ "--sd": `${Math.min(i, 6) * 60}ms` }}>
                <b className="font-display text-base font-medium">{l.name}</b>
                <span className="text-[.88rem] text-[var(--steel)]">{l.level}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= references ================= */}
      <section className="sec references" id="references">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("references").eyebrow}</p>
          <SplitHeading text={sec("references").title} />
          <p className="sub rv">{sec("references").subtitle}</p>
          <div className="refs mt-9 grid grid-cols-2 gap-[1.15rem] max-[960px]:grid-cols-1">
            {(content.references || []).map((r, i) => {
              const mail = mailtoHref(r.email);
              return (
                <article key={r.id ?? i} className="ref rv flex flex-col rounded-[1.15rem] border border-[var(--line)] bg-white/60 p-[1.4rem]" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
                  <div className="avatar mb-4 grid size-12 place-items-center rounded-full border border-[rgba(212,175,55,.55)] bg-[rgba(212,175,55,.16)] font-display text-[.9rem] font-medium text-[var(--brassd)]" aria-hidden="true">
                    {initialsFrom(r.name, r.initials)}
                  </div>
                  <h3 className="m-0 mb-1 font-display text-[1.05rem] font-medium tracking-[-.01em]">{r.name}</h3>
                  <p className="title m-0 mb-[.15rem] text-[.86rem] font-medium text-[var(--brassd)]">{r.title}</p>
                  <p className="org m-0 mb-[1.15rem] text-[.86rem] text-[var(--steel)]">{r.org}</p>
                  {r.phone || mail ? (
                    <div className="reach mt-auto grid gap-[.35rem] border-t border-[var(--line)] pt-[.9rem] text-[.9rem] [&_a]:text-[var(--steel)] [&_a]:no-underline hover:[&_a]:text-[var(--brassd)]">
                      {r.phone ? <a href={telHref(r.phone)}>{r.phone}</a> : null}
                      {mail ? <a href={mail}>{r.email}</a> : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
          <p className="ref-note rv m-0 mt-5 max-w-[42rem] text-[.82rem] text-[var(--steel)]">{sections?.references?.note || ""}</p>
          <div className={`${ROW} cv-cta rv mt-8`}>
            <a className="btn" href="#contact">
              {t("Get in touch")}
            </a>
            <a className="btn ghost" href="#experiences">
              {t("Review experience")}
            </a>
          </div>
        </div>
      </section>

      {/* ================= achievements ================= */}
      <section className="sec achievements" id="achievements">
        <div className="wrap full">
          <p className={EYEBROW}>{sec("achievements").eyebrow}</p>
          <SplitHeading text={sec("achievements").title} />
          <p className="sub rv">{sec("achievements").subtitle}</p>
          <div className="ach-grid mt-9 grid auto-rows-fr grid-cols-3 gap-4 max-[960px]:grid-cols-1">
            {(content.achievements || []).map((a, i) => (
              <article key={a.id ?? i} className="ach rv flex h-full items-stretch gap-4 rounded-[1.15rem] border border-[var(--line)] bg-white/60 px-[1.4rem] py-[1.35rem]" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
                <span className="ach-no flex-none self-start font-display text-[1.35rem]/[1] font-medium tracking-[-.04em] text-[rgba(29,29,31,.18)]">{pad2(i + 1)}</span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="when m-0 mb-[.55rem] font-display text-[.68rem] font-semibold uppercase tracking-[.13em] text-[var(--brassd)]">{a.tag}</p>
                  <h3 className="m-0 mb-2 font-display text-[1.05rem]/[1.35] font-medium tracking-[-.01em]">{a.title}</h3>
                  <p className="ach-desc m-0 line-clamp-4 text-[.9rem]/[1.5] text-[var(--steel)]">{a.description}</p>
                  <button
                    type="button"
                    className="ach-more mt-auto cursor-pointer self-start border-0 bg-transparent px-0 pt-[.7rem] pb-0 text-[.82rem] font-semibold tracking-[.02em] text-[var(--brassd)] transition-colors hover:text-[var(--bone)] hover:underline"
                    onClick={() =>
                      setAchDetail({
                        when: a.tag || "",
                        title: a.title || "",
                        description: String(a.description || "").replace(/\s+/g, " ").trim(),
                      })
                    }
                  >
                    {t("Read more")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= home gallery coverflow ================= */}
      <section className="sec hg-gallery px-[clamp(1.25rem,5vw,5rem)] py-[clamp(3rem,8vh,6rem)]" id="gallery">
        <div className="wrap full">
          <p className={EYEBROW}>
            {linked.linked ? (
              <>
                <a href="gallery.html">{linked.linked}</a>
                {linked.rest}
              </>
            ) : (
              linked.rest
            )}
          </p>
          <SplitHeading text={g.title} />
          <p className="sub rv">{g.subtitle}</p>
          <Coverflow photos={coverflow} t={t} />
        </div>
      </section>

      <SiteFooter content={content} homePrefix="" t={t} />

      <dialog
        ref={achDlgRef}
        className="ach-pop"
        aria-label={t("Achievement details")}
        onClick={(e) => {
          if (e.target === achDlgRef.current) closeAch();
        }}
        onCancel={(e) => {
          e.preventDefault();
          closeAch();
        }}
        onClose={() => setAchDetail(null)}
      >
        <button type="button" className="ach-pop-close" aria-label={t("Close")} onClick={closeAch}>
          ×
        </button>
        <p className="when">{achDetail?.when || ""}</p>
        <h3>{achDetail?.title || ""}</h3>
        <p>{achDetail?.description || ""}</p>
      </dialog>
    </main>
  );
}
