import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import SiteHeader from "./components/SiteHeader.jsx";
import Home from "./pages/Home.jsx";
import Gallery from "./pages/Gallery.jsx";
import News from "./pages/News.jsx";
import { KM } from "./i18n/km.js";
import { rememberQueryLang, resolveLang } from "./lib/content.js";

function pageOf(pathname) {
  const p = String(pathname || "/").replace(/\/+$/, "") || "/";
  if (p === "/" || p === "/index.html") return "index";
  if (p === "/gallery" || p === "/gallery.html") return "gallery";
  if (p === "/news" || p === "/news.html") return "news";
  return "other";
}

function ScrollManager({ readyKey }) {
  const loc = useLocation();
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }, []);
  useEffect(() => {
    if (loc.hash) {
      const id = decodeURIComponent(loc.hash.slice(1));
      const target = document.getElementById(id);
      if (target) {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => target.scrollIntoView({ block: "start" }));
        } else {
          target.scrollIntoView({ block: "start" });
        }
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [loc.pathname, loc.hash, readyKey]);
  return null;
}

function PublicApp({ content, lang, t }) {
  const loc = useLocation();
  const page = pageOf(loc.pathname);

  useEffect(() => {
    document.body.className = page === "index" ? "page-cv" : page === "gallery" ? "page-gallery" : page === "news" ? "page-news" : "";
  }, [page]);

  const shared = { content, lang, t };
  const readyKey = `${lang}:${content.generatedAt || ""}`;

  return (
    <>
      <div className="fx" aria-hidden="true" />
      <SiteHeader lang={lang} page={page} t={t} />
      <ScrollManager readyKey={readyKey} />
      <Routes>
        <Route path="/" element={<Home {...shared} />} />
        <Route path="/index.html" element={<Home {...shared} />} />
        <Route path="/gallery" element={<Gallery {...shared} />} />
        <Route path="/gallery.html" element={<Gallery {...shared} />} />
        <Route path="/news" element={<News {...shared} />} />
        <Route path="/news.html" element={<News {...shared} />} />
        <Route
          path="*"
          element={
            <main className="sec">
              <div className="wrap full">
                <h2>Page not found</h2>
                <p className="sub mt-4">
                  <a href="/">Back to home</a>
                </p>
              </div>
            </main>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  const lang = useMemo(() => resolveLang(), []);
  const t = useMemo(() => {
    const dict = lang === "km" ? KM : null;
    return (key) => (dict && dict[key] !== undefined ? dict[key] : key);
  }, [lang]);

  const [content, setContent] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.documentElement.lang = lang;
    rememberQueryLang(lang);
  }, [lang]);

  useEffect(() => {
    let alive = true;
    setError("");
    fetch(`/api/content?lang=${lang}`, { headers: { Accept: "application/json" }, credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load the site content.");
        return res.json();
      })
      .then((data) => {
        if (alive) setContent(data);
      })
      .catch((err) => {
        if (alive) setError(err && err.message ? err.message : "Could not load the site content.");
      });
    return () => {
      alive = false;
    };
  }, [lang, attempt]);

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--void)] p-6 text-center">
        <div>
          <p className="mb-5 text-black/70">{error}</p>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setContent(null);
              setError("");
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--void)]" role="status" aria-live="polite">
        <span className="inline-block size-8 animate-spin rounded-full border-2 border-black/15 border-t-[var(--brass)]" aria-label="Loading" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <PublicApp content={content} lang={lang} t={t} />
    </BrowserRouter>
  );
}
