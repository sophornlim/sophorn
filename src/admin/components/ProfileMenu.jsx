/* Top-right account dropdown: language flags, dark mode toggle, profile link, sign out. */
import { useEffect, useRef, useState } from "react";
import { adminLangSwitch, getAdminLang, t } from "../i18n/index.js";
import Icon from "./Icon.jsx";
import { EnglishFlag, KhmerFlag } from "../../components/CountryFlags.jsx";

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
              <KhmerFlag className="flag" />
            </button>
            <button
              type="button"
              className={`pm-flag${lang === "en" ? " is-on" : ""}`}
              title="English"
              aria-label="English"
              onClick={() => adminLangSwitch("en")}
            >
              <EnglishFlag className="flag" />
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
