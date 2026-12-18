/* Top-right account dropdown: language flags, dark mode toggle, profile link, sign out. */
import { useEffect, useRef, useState } from "react";
import { adminLangSwitch, getAdminLang, t } from "../i18n/index.js";
import Icon from "./Icon.jsx";

const KH_FLAG =
  '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#032ea1"></rect><rect y="5" width="30" height="10" fill="#e00025"></rect><g fill="#fff"><path d="M10.8 13.2h8.4v-.6h-.8V9.4l-1.2-1.1V6.8h-.9v1.3h-3.6V6.8h-.9v1.5l-1.2 1.1v3.2h-.8z"></path><rect x="9.6" y="11.5" width=".9" height="1.7"></rect><rect x="19.5" y="11.5" width=".9" height="1.7"></rect></g></svg>';
const EN_FLAG =
  '<svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#012169"></rect><path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8"></path><path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" stroke-width="4"></path><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13"></path><path d="M30 0v40M0 20h60" stroke="#c8102e" stroke-width="7"></path></svg>';

function initials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "A";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export default function ProfileMenu({ admin, dark, onToggleDark, onLogout }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const lang = getAdminLang();
  const name = admin ? admin.display_name || admin.username || "Admin" : "Admin";
  const username = admin ? admin.username || "admin" : "admin";
  const ini = initials(name);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="profile" id="profile" ref={rootRef}>
      <button
        className="profile-btn avatar"
        id="topAvatar"
        type="button"
        aria-haspopup="true"
        aria-expanded={open ? "true" : "false"}
        aria-label="Account menu"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        {ini}
      </button>
      <div className="profile-menu" id="profileMenu" role="menu" hidden={!open}>
        <div className="pm-head">
          <span className="avatar">{ini}</span>
          <div className="pm-id">
            <strong id="pmName">{name}</strong>
            <small id="pmUser">@{username}</small>
          </div>
        </div>
        <div className="pm-lang">
          <span className="pm-label">{t("Language")}</span>
          <div className="pm-flags">
            <button
              type="button"
              className={`pm-flag${lang === "km" ? " is-on" : ""}`}
              title="ភាសាខ្មែរ"
              aria-label="ភាសាខ្មែរ"
              onClick={() => adminLangSwitch("km")}
            >
              <span className="flag" dangerouslySetInnerHTML={{ __html: KH_FLAG }} />
            </button>
            <button
              type="button"
              className={`pm-flag${lang === "en" ? " is-on" : ""}`}
              title="English"
              aria-label="English"
              onClick={() => adminLangSwitch("en")}
            >
              <span className="flag" dangerouslySetInnerHTML={{ __html: EN_FLAG }} />
            </button>
          </div>
        </div>
        <div className="pm-sep" />
        <button type="button" className="pm-item" id="darkToggle" onClick={onToggleDark}>
          <Icon name="moon" />
          <span>{t(dark ? "Light mode" : "Dark mode")}</span>
        </button>
        <a className="pm-item" href="#/account" onClick={() => setOpen(false)}>
          <Icon name="user" />
          <span>{t("Profile settings")}</span>
        </a>
        <div className="pm-sep" />
        <button type="button" className="pm-item pm-logout" onClick={onLogout}>
          <Icon name="logout" />
          <span>{t("Sign out")}</span>
        </button>
      </div>
    </div>
  );
}
