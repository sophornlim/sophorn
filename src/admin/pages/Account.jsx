/* Account view: profile, password and session information. */
import { useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { formatDate } from "../../shared/format.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import { useToast } from "../components/Toast.jsx";
import { PageHeader } from "../components/ui.jsx";

export default function AccountPage({ admin = {}, onAdminUpdated, onLogout }) {
  const toast = useToast();

  /* ---------------- profile ---------------- */
  const [username, setUsername] = useState(admin.username || "");
  const [displayName, setDisplayName] = useState(admin.display_name || "");
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const usernameRef = useRef(null);
  const savingProfileRef = useRef(false);

  useEffect(() => {
    setUsername(admin.username || "");
    setDisplayName(admin.display_name || "");
  }, [admin.username, admin.display_name]);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (savingProfileRef.current) return;
    setProfileError("");
    const nextUsername = username.trim();
    const nextDisplayName = displayName.trim();
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(nextUsername)) {
      setProfileError("Username must be 3–40 characters (letters, numbers, dot, dash, underscore).");
      if (usernameRef.current) usernameRef.current.focus();
      return;
    }
    savingProfileRef.current = true;
    setSavingProfile(true);
    try {
      const res = await api.put("/account/profile", { username: nextUsername, display_name: nextDisplayName });
      if (onAdminUpdated) onAdminUpdated(res.admin);
      setUsername(res.admin.username);
      setDisplayName(res.admin.display_name || "");
      toast("Profile updated");
    } catch (err) {
      setProfileError(err.message || "Something went wrong.");
    } finally {
      savingProfileRef.current = false;
      setSavingProfile(false);
    }
  }

  /* ---------------- password ---------------- */
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [updating, setUpdating] = useState(false);
  const currentRef = useRef(null);
  const newRef = useRef(null);
  const confirmRef = useRef(null);
  const updatingRef = useRef(false);

  function showPwError(message, input) {
    setPwError(message);
    if (input && input.current) input.current.focus();
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (updatingRef.current) return;
    setPwError("");
    const current = currentPassword;
    const next = newPassword;
    const confirm = confirmPassword;
    if (!current) return showPwError("Enter your current password.", currentRef);
    if (next.length < 8) return showPwError("New password must be at least 8 characters long.", newRef);
    if (next !== confirm) return showPwError("The new passwords do not match.", confirmRef);
    updatingRef.current = true;
    setUpdating(true);
    try {
      await api.post("/account/password", { current_password: current, new_password: next });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Password changed. Other devices have been signed out.");
    } catch (err) {
      const message = err.message || "Something went wrong.";
      showPwError(message, message.toLowerCase().includes("current") ? currentRef : null);
    } finally {
      updatingRef.current = false;
      setUpdating(false);
    }
  }

  return (
    <div className="view">
      <PageHeader
        title="Account"
        subtitle="Manage how you sign in and how your name appears in the admin panel."
      />
      <div className="account-grid">
        <section className="panel account-card">
          <div className="panel-head">
            <h2>{t("Profile")}</h2>
            <p className="panel-sub">{t("Your sign-in username and display name.")}</p>
          </div>
          <form className="form-grid account-form" noValidate onSubmit={handleProfileSubmit}>
            <div className="form-error" role="alert" hidden={!profileError}>
              {profileError ? t(profileError) : ""}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="acc_username">
                {t("Username")}
              </label>
              <input
                ref={usernameRef}
                type="text"
                id="acc_username"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <p className="hint">
                {t("3–40 characters: letters, numbers, dot, dash or underscore.")}
              </p>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="acc_display">
                {t("Display name")}
              </label>
              <input
                type="text"
                id="acc_display"
                autoComplete="name"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <p className="hint">{t("Shown in the sidebar and activity log.")}</p>
            </div>
            <div className="form-actions field-full">
              <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                <Icon name="check" />
                <span>{savingProfile ? t("Saving…") : t("Save profile")}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="panel account-card">
          <div className="panel-head">
            <h2>{t("Password")}</h2>
            <p className="panel-sub">{t("Choose a strong password you do not use elsewhere.")}</p>
          </div>
          <form className="form-grid account-form" noValidate onSubmit={handlePasswordSubmit}>
            <div className="form-error" role="alert" hidden={!pwError}>
              {pwError ? t(pwError) : ""}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="acc_current">
                {t("Current password")}
              </label>
              <input
                ref={currentRef}
                type="password"
                id="acc_current"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="acc_new">
                {t("New password")}
              </label>
              <input
                ref={newRef}
                type="password"
                id="acc_new"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <p className="hint">
                {t("At least 8 characters. All other signed-in devices will be signed out.")}
              </p>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="acc_confirm">
                {t("Confirm new password")}
              </label>
              <input
                ref={confirmRef}
                type="password"
                id="acc_confirm"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="form-actions field-full">
              <button className="btn btn-primary" type="submit" disabled={updating}>
                <Icon name="lock" />
                <span>{updating ? t("Updating…") : t("Change password")}</span>
              </button>
            </div>
          </form>
        </section>

        <div className="panel account-session">
          <div className="panel-head">
            <h2>{t("Session")}</h2>
          </div>
          <dl className="session-facts">
            <div>
              <dt>{t("Signed in as")}</dt>
              <dd>{admin.username || "—"}</dd>
            </div>
            <div>
              <dt>{t("Last sign-in")}</dt>
              <dd>{admin.last_login_at ? formatDate(admin.last_login_at) : t("This session")}</dd>
            </div>
            <div>
              <dt>{t("Session started")}</dt>
              <dd>
                {admin.created_at
                  ? `${t("Account created")} ${formatDate(admin.created_at, false)}`
                  : "—"}
              </dd>
            </div>
          </dl>
          <div className="session-actions">
            <button className="btn btn-ghost" type="button" onClick={onLogout}>
              <Icon name="logout" />
              {t("Sign out of this device")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
