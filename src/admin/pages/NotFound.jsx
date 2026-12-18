/* Admin 404 view for unknown hash routes. */
import { t } from "../i18n/index.js";

export default function NotFound({ navigate }) {
  return (
    <div className="view">
      <div className="not-found">
        <p className="not-found-code">404</p>
        <h1>{t("This section does not exist")}</h1>
        <p>{t("The admin page you tried to open could not be found.")}</p>
        <button className="btn btn-primary" type="button" onClick={() => navigate("dashboard")}>
          {t("Back to dashboard")}
        </button>
      </div>
    </div>
  );
}
