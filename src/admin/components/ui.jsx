/* Small presentational helpers shared across admin views. */
import { Children, Fragment } from "react";
import Icon from "./Icon.jsx";
import { t } from "../i18n/index.js";

export function LoadingBlock({ label = "Loading…" }) {
  return (
    <div className="loading-block">
      <span className="spinner" />
      <span>{t(label)}</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }) {
  return (
    <div className="error-block">
      <p>{t(message || "Something went wrong.")}</p>
      {onRetry ? (
        <button className="btn btn-ghost" type="button" onClick={onRetry}>
          {t("Try again")}
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon = "list", title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-ic">
        <Icon name={icon} />
      </div>
      <h3>{t(title)}</h3>
      {text ? <p>{t(text)}</p> : null}
      {action || null}
    </div>
  );
}

export function Badge({ kind = "neutral", children }) {
  return <span className={`badge badge-${kind}`}>{typeof children === "string" ? t(children) : children}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  const list = (Array.isArray(actions) ? actions : actions ? [actions] : []).filter(Boolean);
  const keyed = Children.toArray(list);
  return (
    <header className="page-head">
      <div>
        <h1>{t(title)}</h1>
        {subtitle ? <p className="page-sub">{t(subtitle)}</p> : null}
      </div>
      {keyed.length ? (
        <div className="page-actions">{keyed.length === 1 ? keyed[0] : keyed.map((item, i) => <Fragment key={i}>{item}</Fragment>)}</div>
      ) : null}
    </header>
  );
}

export function capitalize(text) {
  const value = String(text || "");
  return value.charAt(0).toUpperCase() + value.slice(1);
}
