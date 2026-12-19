/* Authenticated admin shell: sidebar navigation, topbar and hash routing. */
import { useCallback, useEffect, useRef, useState } from "react";
import { RESOURCES } from "./config/schema.js";
import { t } from "./i18n/index.js";
import Icon from "./components/Icon.jsx";
import ProfileMenu from "./components/ProfileMenu.jsx";
import DashboardPage from "./pages/Dashboard.jsx";
import SettingsPage from "./pages/Settings.jsx";
import CollectionPage from "./pages/Collection.jsx";
import ExperiencesPage from "./pages/Experiences.jsx";
import SkillsPage from "./pages/Skills.jsx";
import MediaPage from "./pages/Media.jsx";
import AccountPage from "./pages/Account.jsx";
import NotFound from "./pages/NotFound.jsx";

const NAV = [
  { label: "Overview", items: [{ route: "dashboard", title: "Dashboard", icon: "dashboard" }] },
  {
    label: "Home page",
    items: [
      { route: "settings", title: "Site settings", icon: "sliders" },
      { route: "experiences", title: "Experiences", icon: "briefcase" },
      { route: "summary-facts", title: "Summary facts", icon: "list" },
      { route: "summary-stats", title: "Summary stats", icon: "chart" },
      { route: "education", title: "Education", icon: "cap" },
      { route: "certifications", title: "Certifications", icon: "award" },
      { route: "skill-groups", title: "Skill groups", icon: "tools" },
      { route: "skills", title: "Skills", icon: "check" },
      { route: "languages", title: "Languages", icon: "globe" },
      { route: "references", title: "References", icon: "users" },
      { route: "achievements", title: "Achievements", icon: "star" },
    ],
  },
  {
    label: "Gallery & knowledge",
    items: [
      { route: "gallery-photos", title: "Gallery", icon: "image" },
      { route: "signals", title: "Knowledge signals", icon: "radio" },
      { route: "signal-categories", title: "Knowledge categories", icon: "folder" },
    ],
  },
  {
    label: "Library & account",
    items: [
      { route: "media", title: "Media library", icon: "folder" },
      { route: "account", title: "Account", icon: "user" },
    ],
  },
];

const NAV_ITEMS = NAV.flatMap((group) => group.items);

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const parts = raw
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch (_) {
        return part;
      }
    });
  return { route: parts[0] || "dashboard", param: parts.slice(1).join("/") };
}

function useHashRoute() {
  const [loc, setLoc] = useState(() => ({ ...parseHash(), seq: 0 }));

  useEffect(() => {
    if (!location.hash || location.hash === "#/" || location.hash === "#") {
      history.replaceState(null, "", location.pathname + location.search + "#/dashboard");
    }
    const onChange = () => setLoc((prev) => ({ ...parseHash(), seq: prev.seq + 1 }));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((nextRoute) => {
    const target = "#/" + nextRoute;
    if (location.hash === target) setLoc((prev) => ({ ...parseHash(), seq: prev.seq + 1 }));
    else location.hash = target;
  }, []);

  return { ...loc, navigate };
}

export default function Shell({ admin, setAdmin, onLogout }) {
  const { route, param, seq, navigate } = useHashRoute();
  const [collapsed, setCollapsed] = useState(() => document.documentElement.classList.contains("side-collapsed"));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("admin-dark"));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const viewRootRef = useRef(null);

  const def = NAV_ITEMS.find((item) => item.route === route) || null;
  const activeRoute = def ? route : "";
  const topbarTitle = def ? t(def.title) : t("Page not found");

  useEffect(() => {
    document.title = def ? `${def.title} · Content Manager` : "Not found · Content Manager";
  }, [def]);

  useEffect(() => {
    setSidebarOpen(false);
    if (viewRootRef.current) viewRootRef.current.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [route, param]);

  function toggleCollapsed() {
    const next = !document.documentElement.classList.contains("side-collapsed");
    document.documentElement.classList.toggle("side-collapsed", next);
    try {
      localStorage.setItem("admin-side-collapsed", next ? "1" : "0");
    } catch (_) {
      /* storage unavailable */
    }
    setCollapsed(next);
  }

  function toggleDark() {
    const next = !document.documentElement.classList.contains("admin-dark");
    document.documentElement.classList.toggle("admin-dark", next);
    try {
      localStorage.setItem("admin-dark", next ? "1" : "0");
    } catch (_) {
      /* storage unavailable */
    }
    setDark(next);
  }

  function renderPage() {
    if (!def) return <NotFound navigate={navigate} />;
    switch (route) {
      case "dashboard":
        return <DashboardPage navigate={navigate} />;
      case "settings":
        return <SettingsPage key={`${param}:${seq}`} param={param} />;
      case "experiences":
        return <ExperiencesPage />;
      case "skills":
        return <SkillsPage navigate={navigate} />;
      case "media":
        return <MediaPage />;
      case "account":
        return <AccountPage admin={admin} onAdminUpdated={setAdmin} onLogout={onLogout} />;
      default:
        return <CollectionPage key={route} config={RESOURCES[route]} resourceKey={route} />;
    }
  }

  return (
    <div className="app-shell">
      <div className="shell-body">
        <aside className={`sidebar${sidebarOpen ? " is-open" : ""}`} id="sidebar">
          <div className="side-brand">
            <img src="/logo/logo.png" alt="" className="side-logo" />
            <div data-no-i18n="">
              <strong className="admin-brand-name">SOPHORN LIM</strong>
              <span className="admin-brand-subtitle">លឹម សោភ័ណ</span>
            </div>
          </div>
          <nav className="side-nav" aria-label="Admin sections">
            {NAV.map((group) => (
              <div className="nav-group" key={group.label}>
                <p className="nav-label">{t(group.label)}</p>
                {group.items.map((item) => (
                  <a
                    key={item.route}
                    className={`nav-item${item.route === activeRoute ? " is-active" : ""}`}
                    href={`#/${item.route}`}
                    data-route={item.route}
                    title={t(item.title)}
                  >
                    <Icon name={item.icon} />
                    <span>{t(item.title)}</span>
                  </a>
                ))}
              </div>
            ))}
          </nav>
          <div className="side-foot">
            <a className="side-site" href="/" target="_blank" rel="noopener">
              <Icon name="external" />
              <span>{t("View website")}</span>
            </a>
          </div>
        </aside>
        <div
          className={`side-scrim${sidebarOpen ? " is-open" : ""}`}
          onClick={() => setSidebarOpen(false)}
        />
        <div className="main">
          <header className="topbar">
            <button
              className="icon-btn menu-toggle"
              type="button"
              aria-label={t("Open navigation")}
              onClick={() => setSidebarOpen(true)}
            >
              <Icon name="list" />
            </button>
            <div className="topbar-lead">
              <div className="topbar-title">{topbarTitle}</div>
              <button
                className="icon-btn side-collapse"
                id="sideCollapse"
                type="button"
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={collapsed ? "false" : "true"}
                onClick={toggleCollapsed}
              >
                <Icon name="chevronLeft" />
              </button>
            </div>
            <div className="topbar-right">
              <ProfileMenu admin={admin} dark={dark} onToggleDark={toggleDark} onLogout={onLogout} />
            </div>
          </header>
          <main className="main-scroll" id="viewRoot" ref={viewRootRef}>
            {renderPage()}
          </main>
        </div>
      </div>
    </div>
  );
}
