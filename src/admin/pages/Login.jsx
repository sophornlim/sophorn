/* Admin login screen. */
import { useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { adminLang, adminLangSwitch, t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import { EnglishFlag, KhmerFlag } from "../../components/CountryFlags.jsx";

export default function Login({ notice = "", onSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const brandNameRef = useRef(null);
  const brandSubtitleRef = useRef(null);
  const aliveRef = useRef(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    document.title = "Sign in · Content Manager";
    function fitBrandSubtitle() {
      const brandName = brandNameRef.current;
      const subtitle = brandSubtitleRef.current;
      if (!brandName || !subtitle) return;

      const measureText = (element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().width;
      };

      subtitle.style.letterSpacing = "0px";
      const naturalWidth = measureText(subtitle);
      subtitle.style.letterSpacing = "1px";
      const onePixelWider = measureText(subtitle);
      const trackingWidth = onePixelWider - naturalWidth;
      const targetWidth = measureText(brandName);
      const letterSpacing = trackingWidth > 0
        ? (targetWidth - naturalWidth) / trackingWidth
        : 0;
      subtitle.style.letterSpacing = `${letterSpacing}px`;
    }

    const raf = requestAnimationFrame(() => {
      if (usernameRef.current) usernameRef.current.focus();
      fitBrandSubtitle();
    });
    window.addEventListener("resize", fitBrandSubtitle);
    if (document.fonts?.ready) document.fonts.ready.then(() => {
      if (aliveRef.current) fitBrandSubtitle();
    });
    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fitBrandSubtitle);
    };
  }, []);

  function toggleShow() {
    setShowPassword((prev) => !prev);
    requestAnimationFrame(() => {
      if (passwordRef.current) passwordRef.current.focus();
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError("");
    const user = username.trim();
    const pass = password;
    if (!user || !pass) {
      setError("Enter both your username and password.");
      const target = !user ? usernameRef.current : passwordRef.current;
      if (target) target.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await api.post("/login", { username: user, password: pass }, { noAuthHandler: true });
      setPassword("");
      if (onSuccess) onSuccess(res.admin);
    } catch (err) {
      if (aliveRef.current) {
        setError(err.message || "Could not sign in.");
        if (err.status === 401 || err.status === 400) {
          setPassword("");
          if (passwordRef.current) passwordRef.current.focus();
        }
      }
    } finally {
      submittingRef.current = false;
      if (aliveRef.current) setSubmitting(false);
    }
  }

  const pwLabel = showPassword ? t("Hide password") : t("Show password");

  return (
    <div className="login-shell">
      <div className="login-page">
        <div className="login-language-switch" role="group" aria-label={t("Language")}>
          <button
            type="button"
            className="login-language-option"
            data-lang="km"
            aria-label="ភាសាខ្មែរ"
            title="ភាសាខ្មែរ"
            aria-pressed={adminLang === "km"}
            onClick={() => adminLangSwitch("km")}
          >
            <KhmerFlag />
          </button>
          <button
            type="button"
            className="login-language-option"
            data-lang="en"
            aria-label="English"
            title="English"
            aria-pressed={adminLang === "en"}
            onClick={() => adminLangSwitch("en")}
          >
            <EnglishFlag />
          </button>
        </div>
        <section className="login-art">
          <div className="login-art-top">
            <img className="login-logo" src="/logo/logo.png" alt="" />
            <div className="login-brand-copy">
              <p className="login-kicker" ref={brandNameRef}>Sophorn Lim</p>
              <h1 className="admin-brand-subtitle login-brand-title" ref={brandSubtitleRef}>លឹម សោភ័ណ</h1>
            </div>
          </div>
          <div className="login-art-mid">
            <img
              className="login-art-photo"
              src="https://7cjc4y9242fkzqhq.public.blob.vercel-storage.com/media/Experiences-7ec898af-1265-4938-a56d-a2b6efd89615.webp"
              alt="Experiences"
            />
            <div className="login-art-copy">
              <p className="login-lead">
                {t("Update every page, photo and headline on the website — in English and Khmer — without touching code.")}
              </p>
              <ul className="login-points">
                <li>
                  <Icon name="check" />
                  {t("Edit the home, gallery and knowledge pages")}
                </li>
                <li>
                  <Icon name="check" />
                  {t("Upload and reuse images from the media library")}
                </li>
                <li>
                  <Icon name="check" />
                  {t("Manage English and Khmer content side by side")}
                </li>
              </ul>
            </div>
          </div>
          <a className="login-back" href="/">
            <Icon name="external" />
            {t("Back to website")}
          </a>
        </section>

        <section className="login-panel">
          <div className="login-card">
            <p className="login-eyebrow">{t("Admin access")}</p>
            <h2>{t("Welcome back")}</h2>
            <p className="login-sub">{t("Sign in to manage the site content.")}</p>
            {notice ? <p className="login-notice">{t(notice)}</p> : null}
            <form className="login-form" noValidate onSubmit={handleSubmit}>
              <div className="login-error" role="alert" hidden={!error}>
                {error ? t(error) : ""}
              </div>
              <div className="field field-full">
                <label className="field-label" htmlFor="login_user">
                  {t("Username")}
                </label>
                <input
                  ref={usernameRef}
                  type="text"
                  id="login_user"
                  name="username"
                  autoComplete="username"
                  required
                  autoFocus
                  placeholder={t("Your username")}
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="field field-full">
                <label className="field-label" htmlFor="login_pass">
                  {t("Password")}
                </label>
                <div className="pw-wrap">
                  <input
                    ref={passwordRef}
                    type={showPassword ? "text" : "password"}
                    id="login_pass"
                    name="password"
                    autoComplete="current-password"
                    required
                    placeholder={t("Your password")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    aria-label={pwLabel}
                    title={pwLabel}
                    onClick={toggleShow}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} />
                  </button>
                </div>
              </div>
              <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={submitting}>
                <span>{submitting ? t("Signing in…") : t("Sign in")}</span>
              </button>
            </form>
            <p className="login-foot">
              {t("Authorized editors only. Sessions expire automatically after a period of inactivity.")}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
