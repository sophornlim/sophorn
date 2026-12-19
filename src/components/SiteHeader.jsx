import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STORE, writeLangCookie } from "../lib/content.js";

const NAV_LINKS = [
  { id: "top", label: "Home" },
  { id: "about", label: "About" },
  { id: "experiences", label: "Experiences" },
  { id: "education", label: "Education" },
  { id: "certification", label: "Certification" },
  { id: "skills", label: "Technical Skill" },
  { id: "achievements", label: "Achievements" },
];

const TOOL_BTN =
  "tool-btn grid size-[2.4rem] cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-white/55 p-0 text-[var(--brand)] transition duration-200 hover:-translate-y-px hover:border-black/30 hover:bg-white aria-[current=page]:border-black/30 aria-[current=page]:bg-white max-[1320px]:min-[961px]:size-[2.2rem]";

function Snippet({ text, query }) {
  const at = text.toLowerCase().indexOf(query);
  if (at < 0) return text;
  const start = Math.max(0, at - 42);
  const end = Math.min(text.length, at + query.length + 68);
  return (
    <>
      {start > 0 ? "…" : null}
      {text.slice(start, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length, end)}
      {end < text.length ? "…" : null}
    </>
  );
}

export default function SiteHeader({ lang, page, t }) {
  const isIndex = page === "index";
  const homeHref = useCallback((id) => (isIndex ? `#${id}` : `index.html#${id}`), [isIndex]);

  /* ---------------- active nav link + scroll spy ---------------- */
  const [active, setActive] = useState(isIndex ? "top" : "");
  const navRef = useRef(null);
  const headerRef = useRef(null);
  const mobileMenuToggleRef = useRef(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const closeOnDesktop = () => {
      if (window.innerWidth > 1200) setMobileMenuOpen(false);
    };
    window.addEventListener("resize", closeOnDesktop);
    return () => window.removeEventListener("resize", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) setMobileMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        mobileMenuToggleRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!isIndex) return undefined;
    const sections = Array.from(document.querySelectorAll("main section[id]"));
    if (!("IntersectionObserver" in window) || !sections.length) return undefined;
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = e.target.id;
          if (NAV_LINKS.some((l) => l.id === id)) setActive(id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
    return () => spy.disconnect();
  }, [isIndex, lang]);

  useEffect(() => {
    const rail = navRef.current;
    if (!rail) return;
    const link = rail.querySelector('a[aria-current="page"]') || rail.querySelector("a.active");
    if (!link) return;
    if (rail.scrollWidth <= rail.clientWidth + 1) return;
    const left = link.offsetLeft - (rail.clientWidth - link.offsetWidth) / 2;
    if (typeof rail.scrollTo === "function") rail.scrollTo({ left, behavior: "auto" });
    else rail.scrollLeft = left;
  }, [active, lang]);

  useEffect(() => {
    if (!isIndex) return undefined;
    const ready = () => {
      const rail = navRef.current;
      if (!rail) return;
      const link = rail.querySelector('a[aria-current="page"]');
      if (link && rail.scrollWidth > rail.clientWidth + 1) {
        rail.scrollLeft = link.offsetLeft - (rail.clientWidth - link.offsetWidth) / 2;
      }
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
    return undefined;
  }, [isIndex]);

  /* ---------------- logo viewer dialog ---------------- */
  const logoDlgRef = useRef(null);
  const logoTimer = useRef(0);
  const logoClosing = useRef(false);
  const logoReduce = useRef(false);

  useEffect(() => {
    logoReduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => clearTimeout(logoTimer.current);
  }, []);

  const openLogo = () => {
    const dlg = logoDlgRef.current;
    if (!dlg || dlg.open) return;
    logoClosing.current = false;
    dlg.classList.remove("is-closing");
    dlg.showModal();
  };
  const closeLogo = () => {
    const dlg = logoDlgRef.current;
    if (!dlg || !dlg.open || logoClosing.current) return;
    logoClosing.current = true;
    if (logoReduce.current) {
      dlg.close();
      return;
    }
    dlg.classList.add("is-closing");
    logoTimer.current = setTimeout(() => {
      if (dlg.open) dlg.close();
    }, 210);
  };
  const onLogoClose = () => {
    const dlg = logoDlgRef.current;
    if (dlg) dlg.classList.remove("is-closing");
    logoClosing.current = false;
    const brand = brandRef.current;
    if (brand) {
      try {
        brand.focus({ preventScroll: true });
      } catch (_) {
        brand.focus();
      }
    }
  };

  /* ---------------- draggable brand mark ---------------- */
  const brandRef = useRef(null);
  const markRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const angleRef = useRef(0);
  const dragRef = useRef({ active: false, dragged: false, pointerId: null, startX: 0, startAngle: 0 });

  const paintMark = useCallback((animate) => {
    const mark = markRef.current;
    if (!mark) return;
    mark.style.transition = animate ? "" : "none";
    mark.style.transform = `rotateX(7deg) rotateY(${angleRef.current}deg)`;
  }, []);

  useEffect(() => {
    paintMark(true);
  }, [paintMark]);

  const onMarkDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const st = dragRef.current;
    st.active = true;
    st.dragged = false;
    st.pointerId = e.pointerId;
    st.startX = e.clientX;
    st.startAngle = angleRef.current;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };
  const onMarkMove = (e) => {
    const st = dragRef.current;
    if (!st.active || e.pointerId !== st.pointerId) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 3) st.dragged = true;
    angleRef.current = st.startAngle + dx * 1.25;
    paintMark(false);
  };
  const onMarkUp = (e) => {
    const st = dragRef.current;
    if (!st.active || e.pointerId !== st.pointerId) return;
    st.active = false;
    setDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(st.pointerId)) e.currentTarget.releasePointerCapture(st.pointerId);
    } catch (_) {}
    angleRef.current = Math.round(angleRef.current / 360) * 360;
    paintMark(true);
    window.setTimeout(() => {
      st.dragged = false;
    }, 0);
  };
  const onBrandClick = (e) => {
    if (dragRef.current.dragged) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.dragged = false;
      return;
    }
    e.preventDefault();
    openLogo();
  };

  /* ---------------- language flags ---------------- */
  const switchLang = (next) => {
    if (next === lang) return;
    try {
      localStorage.setItem(STORE, next);
    } catch (_) {}
    writeLangCookie(next);
    const url = new URL(location.href);
    if (next === "en") url.searchParams.delete("lang");
    else url.searchParams.set("lang", next);
    location.href = url.href;
  };

  /* ---------------- in-page search ---------------- */
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const popRef = useRef(null);
  const inputRef = useRef(null);
  const toggleRef = useRef(null);
  const flashTimers = useRef(new Map());

  const searchT = useMemo(() => {
    let hint;
    if (page === "news") hint = t("Search the news index and the rest of the page.");
    else if (page === "gallery") hint = t("Search the gallery and the rest of the page.");
    else hint = t("Search names, roles, tools, places — the whole page.");
    return {
      placeholder: t("Search this page…"),
      label: t("Search this page"),
      close: t("Close search"),
      hint,
      emptyTpl: t("No results for “{q}”."),
      contact: t("Contact"),
    };
  }, [page, t]);

  const q = query.replace(/\s+/g, " ").trim();
  const queryLow = q.toLowerCase();

  const results = useMemo(() => {
    if (!q || !searchOpen) return [];
    const out = [];
    const navLinks = Array.from(document.querySelectorAll(".nav nav a"));
    const regions = Array.from(document.querySelectorAll("main section[id], main footer.foot[id]"));
    regions.forEach((region) => {
      const id = region.id;
      const link = navLinks.find((a) => {
        const href = a.getAttribute("href") || "";
        return href === "#" + id || href.slice(-(id.length + 1)) === "#" + id;
      });
      const label = link ? link.textContent.trim() : id === "contact" ? searchT.contact : id;
      region
        .querySelectorAll("h1,h2,h3,p,li,dt,dd,figcaption,.stack span,.lang b,.lang span,.sum-stats b,.sum-stats span")
        .forEach((el) => {
          if (el.closest("[hidden]")) return;
          const text = el.textContent.replace(/\s+/g, " ").trim();
          if (text.length < 2) return;
          out.push({ el, text, low: text.toLowerCase(), label });
        });
    });
    return out.filter((entry) => entry.low.indexOf(queryLow) !== -1).slice(0, 10);
  }, [q, queryLow, searchOpen, searchT, lang, page]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const raf = requestAnimationFrame(() => {
      if (inputRef.current) inputRef.current.focus();
    });
    const onPointerDown = (e) => {
      const pop = popRef.current;
      const toggle = toggleRef.current;
      if (!pop || !toggle) return;
      if (!pop.contains(e.target) && !toggle.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    const timers = flashTimers.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    };
  }, []);

  const selectEntry = (entry) => {
    closeSearch();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) entry.el.scrollIntoView({ block: "center" });
    else entry.el.scrollIntoView({ behavior: "smooth", block: "center" });
    entry.el.classList.remove("search-flash");
    void entry.el.offsetWidth;
    entry.el.classList.add("search-flash");
    const prev = flashTimers.current.get(entry.el);
    if (prev) clearTimeout(prev);
    flashTimers.current.set(
      entry.el,
      setTimeout(() => {
        entry.el.classList.remove("search-flash");
        flashTimers.current.delete(entry.el);
      }, 1900)
    );
  };

  const onSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      if (results.length) {
        e.preventDefault();
        selectEntry(results[0]);
      }
    } else if (e.key === "Escape") {
      closeSearch();
      if (toggleRef.current) toggleRef.current.focus();
    }
  };

  const toggleSearch = () => {
    if (searchOpen) {
      closeSearch();
    } else {
      setSearchOpen(true);
    }
  };

  const closeSearchAndFocus = () => {
    closeSearch();
    if (toggleRef.current) toggleRef.current.focus();
  };

  const linkClass =
    "whitespace-nowrap text-[.95rem] font-normal text-[var(--brand)] no-underline transition-colors hover:text-[var(--brand)] max-[1320px]:min-[961px]:text-[.79rem] max-[960px]:text-[.9rem]";

  return (
    <header ref={headerRef} className="nav fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-4 border-b border-black/5 bg-[var(--void)] px-[clamp(1.25rem,5vw,5rem)] pt-[calc(env(safe-area-inset-top,0px)+.5rem)] pb-2 backdrop-blur-xl backdrop-saturate-150 max-[1320px]:min-[961px]:px-4 max-[1200px]:flex-wrap max-[1200px]:gap-y-[.55rem]">
      <a
        ref={brandRef}
        className={`brand flex items-center gap-[.6rem] no-underline ${dragging ? "is-dragging" : ""}`}
        href={homeHref("top")}
        aria-label={t("Sophorn Lim — view logo")}
        aria-haspopup="dialog"
        draggable={false}
        onClick={onBrandClick}
        onDragStart={(e) => e.preventDefault()}
      >
        <span
          ref={markRef}
          className={`brand-mark ${dragging ? "is-dragging" : ""}`}
          onPointerDown={onMarkDown}
          onPointerMove={onMarkMove}
          onPointerUp={onMarkUp}
          onPointerCancel={onMarkUp}
        >
          <img src="/logo/logo.png" alt="" width="64" height="64" decoding="async" draggable={false} />
        </span>
      </a>

      <nav
        ref={navRef}
        id="primary-navigation"
        aria-label="Primary"
        className={`site-primary-nav flex min-w-0 gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-[1320px]:min-[961px]:gap-[.6rem]${mobileMenuOpen ? " is-open" : ""}`}
      >
        {NAV_LINKS.map((l) => {
          const on = isIndex && active === l.id;
          return (
            <a
              key={l.id}
              href={homeHref(l.id)}
              className={`${linkClass}${on ? " active" : ""}`}
              aria-current={on ? "page" : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
                if (isIndex) {
                  document.body.classList.add("intro-done");
                  setActive(l.id);
                }
              }}
            >
              {t(l.label)}
            </a>
          );
        })}
      </nav>

      <div className="nav-tools flex flex-none items-center gap-[.55rem]">
        <button
          ref={toggleRef}
          className={`${TOOL_BTN} order-1`}
          id="searchToggle"
          type="button"
          aria-label={searchT.label}
          aria-expanded={searchOpen}
          aria-controls="searchPop"
          onClick={toggleSearch}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.05rem] fill-none stroke-current stroke-2 [stroke-linecap:round]">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </button>

        <div className="lang-switch order-3 flex items-center gap-[.15rem] rounded-full border border-[var(--line)] bg-white/55 p-[.2rem]" role="group" aria-label={t("Language")}>
          <button
            type="button"
            data-lang="km"
            aria-label="ភាសាខ្មែរ"
            title="ភាសាខ្មែរ"
            aria-pressed={lang === "km"}
            className="grid h-[1.65rem] w-[2.05rem] cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 opacity-40 transition duration-200 hover:-translate-y-px hover:opacity-80 aria-pressed:opacity-100 aria-pressed:shadow-[0_0_0_2px_rgba(194,65,12,.65)] max-[1320px]:min-[961px]:w-[1.9rem]"
            onClick={() => switchLang("km")}
          >
            <svg viewBox="0 0 30 20" aria-hidden="true" className="block h-[1.05rem] w-[1.55rem] overflow-hidden rounded-[.18rem] shadow-[0_0_0_1px_rgba(0,0,0,.1)]">
              <rect width="30" height="20" fill="#032ea1" />
              <rect y="5" width="30" height="10" fill="#e00025" />
              <g fill="#fff">
                <path d="M10.8 13.2h8.4v-.6h-.8V9.4l-1.2-1.1V6.8h-.9v1.3h-3.6V6.8h-.9v1.5l-1.2 1.1v3.2h-.8z" />
                <rect x="9.6" y="11.5" width=".9" height="1.7" />
                <rect x="19.5" y="11.5" width=".9" height="1.7" />
              </g>
            </svg>
          </button>
          <button
            type="button"
            data-lang="en"
            aria-label="English"
            title="English"
            aria-pressed={lang === "en"}
            className="grid h-[1.65rem] w-[2.05rem] cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 opacity-40 transition duration-200 hover:-translate-y-px hover:opacity-80 aria-pressed:opacity-100 aria-pressed:shadow-[0_0_0_2px_rgba(194,65,12,.65)] max-[1320px]:min-[961px]:w-[1.9rem]"
            onClick={() => switchLang("en")}
          >
            <svg viewBox="0 0 60 40" aria-hidden="true" className="block h-[1.05rem] w-[1.55rem] overflow-hidden rounded-[.18rem] shadow-[0_0_0_1px_rgba(0,0,0,.1)]">
              <rect width="60" height="40" fill="#012169" />
              <path d="M0 0l60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
              <path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" strokeWidth="4" />
              <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
              <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7" />
            </svg>
          </button>
        </div>

        <a
          className={`${TOOL_BTN} knowledge-btn order-2`}
          href="news.html"
          aria-label={t("Knowledge")}
          title={t("Knowledge")}
          aria-current={page === "news" ? "page" : undefined}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[1.05rem]">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
        </a>
        <button
          ref={mobileMenuToggleRef}
          className={`${TOOL_BTN} mobile-menu-toggle order-4`}
          type="button"
          aria-label={t(mobileMenuOpen ? "Close menu" : "Open menu")}
          title={t(mobileMenuOpen ? "Close menu" : "Open menu")}
          aria-expanded={mobileMenuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.2rem] fill-none stroke-current stroke-2 [stroke-linecap:round]">
            {mobileMenuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {searchOpen ? (
        <div className="search-pop" id="searchPop" ref={popRef}>
          <div className="search-box">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              id="searchInput"
              ref={inputRef}
              type="search"
              placeholder={searchT.placeholder}
              autoComplete="off"
              aria-label={searchT.label}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            <button className="sclose" id="searchClose" type="button" aria-label={searchT.close} onClick={closeSearchAndFocus}>
              ×
            </button>
          </div>
          <div className="search-results" id="searchResults" aria-live="polite">
            {q && results.length === 0 ? (
              <div className="search-empty">{searchT.emptyTpl.replace("{q}", q)}</div>
            ) : null}
            {q
              ? results.map((entry, i) => (
                  <button type="button" className="sr-item" key={i} onClick={() => selectEntry(entry)}>
                    <span className="sr-sec">{entry.label}</span>
                    <span className="sr-text">
                      <Snippet text={entry.text} query={queryLow} />
                    </span>
                  </button>
                ))
              : null}
          </div>
          <p className="search-hint m-0 mt-[.55rem] mr-[.6rem] mb-[.15rem] ml-[.6rem] text-[.78rem] text-[var(--steel)]" id="searchHint" hidden={!!q}>
            {searchT.hint}
          </p>
        </div>
      ) : null}

      <dialog
        ref={logoDlgRef}
        className="logo-pop"
        aria-label={t("Sophorn Lim emblem")}
        onClick={(e) => {
          if (e.target === logoDlgRef.current) closeLogo();
        }}
        onCancel={(e) => {
          e.preventDefault();
          closeLogo();
        }}
        onClose={onLogoClose}
      >
        <img src="/logo/logo.png" alt={t("Sophorn Lim emblem logo")} width="1024" height="1024" decoding="async" />
        <button type="button" className="logo-pop-close" aria-label={t("Close logo view")} onClick={closeLogo}>
          ×
        </button>
      </dialog>
    </header>
  );
}
