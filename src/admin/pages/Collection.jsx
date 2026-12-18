/* Generic, schema-driven collection manager (list, search, reorder, toggle, edit). */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import SchemaForm, { useStableId } from "../components/SchemaForm.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import { Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, capitalize } from "../components/ui.jsx";

function assetUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (/^(https?:)?\/\//i.test(s) || s.startsWith("/") || s.startsWith("data:")) return s;
  return "/" + s;
}

export default function CollectionPage({ config }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [related, setRelated] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null);
  const loadedRef = useRef(false);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent && !loadedRef.current) setLoading(true);
      setError("");
      try {
        const relatedKeys = config.related || [];
        const [rows, ...rel] = await Promise.all([
          api.get(`/${config.endpoint}`),
          ...relatedKeys.map((ep) => api.get(`/${ep}`)),
        ]);
        const relMap = {};
        relatedKeys.forEach((ep, i) => {
          relMap[ep] = rel[i];
        });
        setItems(Array.isArray(rows) ? rows : []);
        setRelated(relMap);
        loadedRef.current = true;
        setLoaded(true);
      } catch (err) {
        if (err.status !== 401) setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [config]
  );

  useEffect(() => {
    load();
  }, [load]);

  const normalizedQuery = query.trim().toLowerCase();

  function haystack(record) {
    const parts = [config.listTitle(record), config.listSub(record)];
    for (const field of config.fields) parts.push(record[field.key]);
    return parts.filter(Boolean).join(" ").toLowerCase();
  }

  const rows = normalizedQuery
    ? items.filter((record) => haystack(record).includes(normalizedQuery))
    : items;

  async function move(index, delta) {
    if (normalizedQuery) return;
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const previous = items;
    const next = items.slice();
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    try {
      await api.post("/reorder", {
        resource: config.reorderResource || config.endpoint,
        ids: next.map((record) => record.id),
      });
    } catch (err) {
      setItems(previous);
      toast(err.message, "error");
    }
  }

  async function toggleVisible(record) {
    const next = !record.is_visible;
    try {
      const updated = await api.put(`/${config.endpoint}/${record.id}`, { is_visible: next });
      setItems((prev) =>
        prev.map((item) =>
          item.id === record.id ? { ...item, ...(updated || {}), is_visible: updated && updated.is_visible !== undefined ? updated.is_visible : next } : item
        )
      );
      toast(next ? "Now visible on the site" : "Hidden from the site");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function remove(record) {
    const title = config.listTitle(record) || config.singular;
    const ok = await confirm({
      title: `Delete ${config.singular}?`,
      message: `“${title}” will be permanently removed. This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.del(`/${config.endpoint}/${record.id}`);
      toast(`Deleted “${title}”`);
      await load({ silent: true });
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function openEditor(record) {
    setEditor({ record: record || null });
  }

  const addLabel = `Add ${config.singular}`;
  const countText = normalizedQuery
    ? `${rows.length} of ${items.length}`
    : `${items.length} ${items.length === 1 ? "item" : "items"}`;

  let listBody = null;
  if (error) {
    listBody = <ErrorBlock message={error} onRetry={() => load()} />;
  } else if (loading) {
    listBody = <LoadingBlock label="Loading…" />;
  } else if (!loaded) {
    listBody = null;
  } else if (!items.length) {
    listBody = (
      <EmptyState
        icon={config.icon || "list"}
        title={`No ${config.title.toLowerCase()} yet`}
        text={`Add your first ${config.singular} to see it on the public site.`}
        action={
          <button className="btn btn-primary" type="button" onClick={() => openEditor(null)}>
            <Icon name="plus" />
            {t(addLabel)}
          </button>
        }
      />
    );
  } else if (!rows.length) {
    listBody = (
      <EmptyState
        icon="search"
        title="No matches"
        text={`Nothing matches “${query.trim()}”. Try a different search.`}
      />
    );
  } else {
    listBody = (
      <div className={`item-list${config.thumb ? " has-thumbs" : ""}`}>
        {rows.map((record) => {
          const idx = items.indexOf(record);
          const title = config.listTitle(record) || "Untitled";
          const sub = config.listSub(record) || "";
          const badges = config.badges ? config.badges(record) : [];
          const thumbUrl = config.thumb ? config.thumb(record) : null;
          const visible = Boolean(record.is_visible);
          const canReorder = !normalizedQuery;
          return (
            <article key={record.id} className={`item-row${record.is_visible === false ? " is-hidden" : ""}`}>
              {thumbUrl ? (
                <div className="item-thumb">
                  <img src={assetUrl(thumbUrl)} alt="" loading="lazy" />
                </div>
              ) : (
                <div className="item-icon">
                  <Icon name={config.icon || "list"} />
                </div>
              )}
              <button className="item-open" type="button" onClick={() => openEditor(record)}>
                <span className="item-title">{t(title)}</span>
                {sub ? <span className="item-sub">{sub}</span> : null}
                {badges.length ? (
                  <span className="item-badges">
                    {badges.map((b, i) => (
                      <Badge key={i} kind={b.kind}>
                        {b.text}
                      </Badge>
                    ))}
                  </span>
                ) : null}
              </button>
              <div className="item-actions">
                {config.sortable ? (
                  <>
                    <button
                      className="icon-btn"
                      type="button"
                      title={t(canReorder ? "Move up" : "Clear search to reorder")}
                      aria-label={t("Move up")}
                      disabled={!canReorder || idx === 0}
                      onClick={() => move(idx, -1)}
                    >
                      <Icon name="up" />
                    </button>
                    <button
                      className="icon-btn"
                      type="button"
                      title={t(canReorder ? "Move down" : "Clear search to reorder")}
                      aria-label={t("Move down")}
                      disabled={!canReorder || idx === items.length - 1}
                      onClick={() => move(idx, 1)}
                    >
                      <Icon name="down" />
                    </button>
                  </>
                ) : null}
                {config.visible ? (
                  <button
                    className={`icon-btn toggle-vis${visible ? " is-on" : ""}`}
                    type="button"
                    title={t(visible ? "Visible — click to hide" : "Hidden — click to show")}
                    aria-label={t(visible ? "Hide item" : "Show item")}
                    aria-pressed={String(visible)}
                    onClick={() => toggleVisible(record)}
                  >
                    <Icon name={visible ? "eye" : "eyeOff"} />
                  </button>
                ) : null}
                <button
                  className="icon-btn"
                  type="button"
                  title={t("Edit")}
                  aria-label={`Edit ${title}`}
                  onClick={() => openEditor(record)}
                >
                  <Icon name="edit" />
                </button>
                <button
                  className="icon-btn danger"
                  type="button"
                  title={t("Delete")}
                  aria-label={`Delete ${title}`}
                  onClick={() => remove(record)}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="view">
      <PageHeader
        title={config.title}
        subtitle={config.description}
        actions={
          <button className="btn btn-primary" type="button" onClick={() => openEditor(null)}>
            <Icon name="plus" />
            {t(addLabel)}
          </button>
        }
      />
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" />
          <input
            className="search-input"
            type="search"
            placeholder={t(`Search ${config.title.toLowerCase()}…`)}
            aria-label={t(`Search ${config.title}`)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="count-note">{countText}</span>
      </div>
      <div className="list-host">{listBody}</div>
      {editor ? (
        <CollectionEditor
          config={config}
          record={editor.record}
          related={related}
          onClose={() => setEditor(null)}
          load={load}
        />
      ) : null}
    </div>
  );
}

function CollectionEditor({ config, record, related, onClose, load }) {
  const toast = useToast();
  const formRef = useRef(null);
  const formId = useStableId("form");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const isNew = !record;
  const initial = isNew ? { ...(config.defaults || {}) } : { ...(config.defaults || {}), ...record };
  const size = config.fields.some((field) => field.type === "textarea" || field.type === "image") ? "lg" : "md";
  const saveLabel = isNew ? `Add ${config.singular}` : "Save changes";

  async function handleSubmit(values) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      if (isNew) await api.post(`/${config.endpoint}`, values);
      else await api.put(`/${config.endpoint}/${record.id}`, values);
      onClose();
      toast(isNew ? `${capitalize(config.singular)} added` : "Changes saved");
      await load({ silent: true });
    } catch (err) {
      if (formRef.current) formRef.current.showError(err.message, err.fieldKey);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      title={t(`${isNew ? "Add" : "Edit"} ${config.singular}`)}
      subtitle={
        isNew
          ? t("English values are shown on the Khmer site when a Khmer translation is left empty.")
          : `Editing #${record.id}`
      }
      size={size}
      onClose={onClose}
      footer={[
        <button key="cancel" className="btn btn-ghost" type="button" onClick={onClose}>
          {t("Cancel")}
        </button>,
        <button key="save" className="btn btn-primary" type="submit" form={formId} disabled={saving}>
          {saving ? t("Saving…") : t(saveLabel)}
        </button>,
      ]}
    >
      <SchemaForm
        ref={formRef}
        id={formId}
        fields={config.fields}
        initial={initial}
        related={related}
        isNew={isNew}
        onSubmit={handleSubmit}
      />
    </Modal>
  );
}
