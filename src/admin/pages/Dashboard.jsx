/* Dashboard overview. */
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api.js";
import { timeAgo, formatBytes } from "../../shared/format.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import { ErrorBlock, LoadingBlock, PageHeader } from "../components/ui.jsx";

const STAT_CARDS = [
  { key: "experiences", label: "Experiences", icon: "briefcase", visible: "visible_experiences", route: "experiences" },
  { key: "achievements", label: "Achievements", icon: "star", visible: "visible_achievements", route: "achievements" },
  { key: "gallery_photos", label: "Gallery photos", icon: "image", visible: "visible_gallery", route: "gallery-photos" },
  { key: "signals", label: "Knowledge signals", icon: "radio", visible: "visible_signals", route: "signals" },
  { key: "certifications", label: "Certifications", icon: "award", route: "certifications" },
  { key: "education", label: "Education entries", icon: "cap", route: "education" },
  { key: "skills", label: "Skills", icon: "tools", route: "skills" },
  { key: "referees", label: "References", icon: "users", route: "references" },
  { key: "media", label: "Media files", icon: "folder", route: "media" },
];

const ACTION_KIND = {
  create: "ok",
  update: "info",
  delete: "danger",
  upload: "ok",
  login: "muted",
  logout: "muted",
};

function actionIcon(action) {
  if (action === "create" || action === "upload") return "plus";
  if (action === "delete") return "trash";
  if (action === "login" || action === "logout") return "lock";
  return "edit";
}

function quickAction(label, iconName, onClick) {
  return (
    <button className="quick-action" type="button" onClick={onClick}>
      <span className="quick-ic">
        <Icon name={iconName} />
      </span>
      <span>{t(label)}</span>
      <Icon name="up" />
    </button>
  );
}

export default function DashboardPage({ navigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/dashboard");
      setData(res);
    } catch (err) {
      if (err.status !== 401) setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="view">
      <PageHeader
        title="Dashboard"
        subtitle="A snapshot of the site content and recent activity."
        actions={[
          <a key="site" className="btn btn-ghost" href="/" target="_blank" rel="noopener">
            <Icon name="external" />
            {t("Open website")}
          </a>,
          <button key="settings" className="btn btn-primary" type="button" onClick={() => navigate("settings")}>
            <Icon name="sliders" />
            {t("Edit site settings")}
          </button>,
        ]}
      />
      <div className="dash-body">
        {loading ? (
          <LoadingBlock label="Loading overview…" />
        ) : error ? (
          <ErrorBlock message={error} onRetry={load} />
        ) : data ? (
          <DashboardContent data={data} navigate={navigate} />
        ) : null}
      </div>
    </div>
  );
}

function DashboardContent({ data, navigate }) {
  const counts = data.counts || {};
  const recentActivity = data.recent_activity || [];
  const recentMedia = data.recent_media || [];

  return (
    <>
      <div className="stat-grid">
        {STAT_CARDS.map((card) => {
          const value = counts[card.key] ?? 0;
          const vis = card.visible ? counts[card.visible] : null;
          return (
            <button key={card.key} className="stat-card" type="button" onClick={() => navigate(card.route)}>
              <span className="stat-ic">
                <Icon name={card.icon} />
              </span>
              <span className="stat-meta">
                <span className="stat-value">{String(value)}</span>
                <span className="stat-label">{t(card.label)}</span>
                {vis !== null && vis !== undefined ? (
                  <span className="stat-sub">{`${vis} visible on the site`}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="dash-cols">
        <div className="dash-col">
          <div className="panel quick-panel">
            <div className="panel-head">
              <h2>{t("Quick actions")}</h2>
            </div>
            <div className="quick-grid">
              {quickAction("Edit hero & summary", "sliders", () => navigate("settings"))}
              {quickAction("Add an achievement", "star", () => navigate("achievements"))}
              {quickAction("Add a knowledge signal", "radio", () => navigate("signals"))}
              {quickAction("Upload photos", "upload", () => navigate("gallery-photos"))}
              {quickAction("Open media library", "folder", () => navigate("media"))}
              {quickAction("Change password", "lock", () => navigate("account"))}
            </div>
          </div>

          <div className="panel media-panel">
            <div className="panel-head">
              <h2>{t("Recently uploaded")}</h2>
              <button className="link-btn" type="button" onClick={() => navigate("media")}>
                {t("Open media library")}
              </button>
            </div>
            {recentMedia.length ? (
              <div className="recent-media">
                {recentMedia.map((item, index) => (
                  <figure className="recent-media-item" key={item.id ?? item.url ?? index}>
                    <img src={item.url} alt={item.original_name || ""} loading="lazy" />
                    <figcaption>
                      {item.original_name || "image"}
                      <span>{formatBytes(item.size_bytes)}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="muted">{t("No images uploaded yet.")}</p>
            )}
          </div>
        </div>

        <div className="dash-col">
          <div className="panel activity-panel">
            <div className="panel-head">
              <h2>{t("Recent activity")}</h2>
              <p className="panel-sub">{t("The latest 12 changes made from this panel.")}</p>
            </div>
            {recentActivity.length ? (
              <ul className="activity-list">
                {recentActivity.map((activity, index) => (
                  <li className="activity-item" key={activity.id ?? index}>
                    <span className={`activity-ic kind-${ACTION_KIND[activity.action] || "info"}`}>
                      <Icon name={actionIcon(activity.action)} />
                    </span>
                    <span className="activity-text">
                      <span className="activity-summary">{activity.summary || activity.action}</span>
                      <span className="activity-meta">
                        {`${activity.display_name || activity.username || "System"} · ${timeAgo(activity.created_at)}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{t("No activity recorded yet.")}</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
