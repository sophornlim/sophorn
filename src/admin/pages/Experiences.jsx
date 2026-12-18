/* Experiences manager: timeline roles with bilingual bullet points. */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import SchemaForm, { useStableId } from "../components/SchemaForm.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import { Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "../components/ui.jsx";

const FIELDS = [
  { key: "title_en", label: "Job title (EN)", type: "text", required: ["title_en"] },
  { key: "title_km", label: "Job title (KM)", type: "text", lang: "km" },
  { key: "date_range_en", label: "Date range (EN)", type: "text", placeholder: "Jan 2026 – Present" },
  { key: "date_range_km", label: "Date range (KM)", type: "text", lang: "km" },
  { key: "org_en", label: "Organisation (EN)", type: "text", placeholder: "Ministry of Health · Phnom Penh" },
  { key: "org_km", label: "Organisation (KM)", type: "text", lang: "km" },
  { key: "is_featured", label: "Featured role (highlighted card)", type: "checkbox" },
  { key: "is_wide", label: "Wide layout on the timeline", type: "checkbox" },
  { key: "is_visible", label: "Visible on the public site", type: "checkbox" },
];

export default function ExperiencesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!loadedRef.current) setLoading(true);
    try {
      const rows = await api.get("/experiences");
      setItems(Array.isArray(rows) ? rows : []);
      loadedRef.current = true;
      setLoaded(true);
      setError("");
    } catch (err) {
      if (err.status !== 401) setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const normalizedQuery = query.trim().toLowerCase();

  function haystack(record) {
    return [
      record.title_en,
      record.title_km,
      record.org_en,
      record.org_km,
      record.date_range_en,
      record.date_range_km,
      ...(record.bullets || []).map((b) => `${b.text_en} ${b.text_km}`),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  const rows = normalizedQuery ? items.filter((record) => haystack(record).includes(normalizedQuery)) : items;

  async function move(index, delta) {
    if (normalizedQuery) return;
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const previous = items;
    const next = items.slice();
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    try {
      await api.post("/reorder", { resource: "experiences", ids: next.map((record) => record.id) });
    } catch (err) {
      setItems(previous);
      toast(err.message, "error");
    }
  }

  async function toggleVisible(record) {
    const next = !record.is_visible;
    try {
      const updated = await api.put(`/experiences/${record.id}`, { is_visible: next });
      setItems((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, ...(updated || {}), is_visible: updated && updated.is_visible !== undefined ? updated.is_visible : next }
            : item
        )
      );
      toast(next ? "Now visible on the site" : "Hidden from the site");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function remove(record) {
    const title = record.title_en || record.title_km;
    const count = (record.bullets || []).length;
    const ok = await confirm({
      title: "Delete experience?",
      message: `“${title}” and its ${count} bullet point(s) will be permanently removed.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.del(`/experiences/${record.id}`);
      toast("Experience deleted");
      await load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function openEditor(record) {
    setEditor({ record: record || null });
  }

  const countText = normalizedQuery
    ? `${rows.length} of ${items.length}`
    : `${items.length} ${items.length === 1 ? "role" : "roles"}`;

  let listBody = null;
  if (error) {
    listBody = <ErrorBlock message={error} onRetry={load} />;
  } else if (loading) {
    listBody = <LoadingBlock label="Loading…" />;
  } else if (!loaded) {
    listBody = null;
  } else if (!items.length) {
    listBody = (
      <EmptyState
        icon="briefcase"
        title="No experiences yet"
        text="Add the first role to start building the timeline."
        action={
          <button className="btn btn-primary" type="button" onClick={() => openEditor(null)}>
            <Icon name="plus" />
            {t("Add experience")}
          </button>
        }
      />
    );
  } else if (!rows.length) {
    listBody = <EmptyState icon="search" title="No matches" text="No roles match your search." />;
  } else {
    listBody = (
      <div className="item-list">
        {rows.map((record) => {
          const idx = items.indexOf(record);
          const title = record.title_en || record.title_km || "Untitled role";
          const sub = [record.date_range_en || record.date_range_km, record.org_en || record.org_km].filter(Boolean).join(" · ");
          const bulletCount = (record.bullets || []).length;
          const visible = Boolean(record.is_visible);
          return (
            <article key={record.id} className={`item-row${record.is_visible === false ? " is-hidden" : ""}`}>
              <div className="item-icon">
                <Icon name="briefcase" />
              </div>
              <button className="item-open" type="button" onClick={() => openEditor(record)}>
                <span className="item-title">{t(title)}</span>
                {sub ? <span className="item-sub">{t(sub)}</span> : null}
                <span className="item-badges">
                  {record.is_visible === false ? <Badge kind="muted">Hidden</Badge> : null}
                  {record.is_featured ? <Badge kind="brass">Featured</Badge> : null}
                  {record.is_wide ? <Badge kind="info">Wide</Badge> : null}
                  <Badge kind="neutral">{`${bulletCount} bullet${bulletCount === 1 ? "" : "s"}`}</Badge>
                </span>
              </button>
              <div className="item-actions">
                <button
                  className="icon-btn"
                  type="button"
                  title={t("Move up")}
                  aria-label={t("Move up")}
                  disabled={idx === 0 || Boolean(normalizedQuery)}
                  onClick={() => move(idx, -1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  className="icon-btn"
                  type="button"
                  title={t("Move down")}
                  aria-label={t("Move down")}
                  disabled={idx === items.length - 1 || Boolean(normalizedQuery)}
                  onClick={() => move(idx, 1)}
                >
                  <Icon name="down" />
                </button>
                <button
                  className={`icon-btn toggle-vis${visible ? " is-on" : ""}`}
                  type="button"
                  title={t(visible ? "Visible — click to hide" : "Hidden — click to show")}
                  aria-label={t(visible ? "Hide role" : "Show role")}
                  aria-pressed={String(visible)}
                  onClick={() => toggleVisible(record)}
                >
                  <Icon name={visible ? "eye" : "eyeOff"} />
                </button>
                <button
                  className="icon-btn"
                  type="button"
                  title={t("Edit")}
                  aria-label={t("Edit role")}
                  onClick={() => openEditor(record)}
                >
                  <Icon name="edit" />
                </button>
                <button
                  className="icon-btn danger"
                  type="button"
                  title={t("Delete")}
                  aria-label={t("Delete role")}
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
        title="Experiences"
        subtitle="Roles shown in the professional experience timeline, in display order."
        actions={
          <button className="btn btn-primary" type="button" onClick={() => openEditor(null)}>
            <Icon name="plus" />
            {t("Add experience")}
          </button>
        }
      />
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" />
          <input
            className="search-input"
            type="search"
            placeholder={t("Search roles…")}
            aria-label={t("Search experiences")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="count-note">{countText}</span>
      </div>
      <div className="list-host">{listBody}</div>
      {editor ? (
        <ExperienceEditor
          record={editor.record}
          onClose={() => setEditor(null)}
          load={load}
        />
      ) : null}
    </div>
  );
}

/* ========================================================================== */
/*  Editor modal with bilingual bullet repeater                               */
/* ========================================================================== */

function BulletsField({ bullets, onChange, onAdd, onMove, onRemove }) {
  const hostRef = useRef(null);
  const focusLastRef = useRef(false);

  useEffect(() => {
    if (!focusLastRef.current) return;
    focusLastRef.current = false;
    const host = hostRef.current;
    if (!host) return;
    const rows = host.querySelectorAll(".bullet-row");
    const last = rows[rows.length - 1];
    if (!last) return;
    const textarea = last.querySelector("textarea");
    if (textarea) textarea.focus();
  }, [bullets]);

  function add() {
    focusLastRef.current = true;
    onAdd();
  }

  return (
    <div className="field field-full bullets-field">
      <div className="bullets-head">
        <div>
          <h3>{t("Bullet points")}</h3>
          <p className="hint">{t("Responsibilities and achievements for this role. Rows with empty text are skipped.")}</p>
        </div>
        <button className="btn btn-ghost btn-sm" type="button" onClick={add}>
          <Icon name="plus" />
          {t("Add bullet")}
        </button>
      </div>
      <div className="bullets-list" ref={hostRef}>
        {!bullets.length ? (
          <p className="bullets-empty">{t("No bullet points yet. Add one to describe what this role involved.")}</p>
        ) : null}
        {bullets.map((bullet, i) => (
          <div className="bullet-row" data-bullet={String(i)} key={i}>
            <span className="bullet-no">{String(i + 1).padStart(2, "0")}</span>
            <div className="bullet-inputs">
              <label className="bullet-cell">
                <span>EN</span>
                <textarea
                  rows={2}
                  lang="en"
                  data-lang="en"
                  placeholder={t("English bullet text")}
                  aria-label={t(`Bullet ${i + 1} English`)}
                  value={bullet.text_en}
                  onChange={(e) => onChange(i, "text_en", e.target.value)}
                />
              </label>
              <label className="bullet-cell">
                <span>KM</span>
                <textarea
                  rows={2}
                  lang="km"
                  data-lang="km"
                  placeholder={t("អត្ថបទជាភាសាខ្មែរ")}
                  aria-label={t(`Bullet ${i + 1} Khmer`)}
                  spellCheck={false}
                  value={bullet.text_km}
                  onChange={(e) => onChange(i, "text_km", e.target.value)}
                />
              </label>
            </div>
            <div className="bullet-actions">
              <button
                className="icon-btn"
                type="button"
                title={t("Move up")}
                aria-label={t("Move bullet up")}
                disabled={i === 0}
                onClick={() => onMove(i, -1)}
              >
                <Icon name="up" />
              </button>
              <button
                className="icon-btn"
                type="button"
                title={t("Move down")}
                aria-label={t("Move bullet down")}
                disabled={i === bullets.length - 1}
                onClick={() => onMove(i, 1)}
              >
                <Icon name="down" />
              </button>
              <button
                className="icon-btn danger"
                type="button"
                title={t("Remove bullet")}
                aria-label={t("Remove bullet")}
                onClick={() => onRemove(i)}
              >
                <Icon name="trash" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExperienceEditor({ record, onClose, load }) {
  const toast = useToast();
  const formRef = useRef(null);
  const formId = useStableId("form");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [bullets, setBullets] = useState(() =>
    (record && record.bullets ? record.bullets : []).map((b) => ({
      text_en: b.text_en || "",
      text_km: b.text_km || "",
    }))
  );

  const isNew = !record;
  const initial = isNew ? { is_visible: true, is_featured: false, is_wide: false } : { ...record };
  const saveLabel = isNew ? "Add experience" : "Save changes";

  function updateBullet(index, key, value) {
    setBullets((prev) => prev.map((bullet, i) => (i === index ? { ...bullet, [key]: value } : bullet)));
  }

  function addBullet() {
    setBullets((prev) => [...prev, { text_en: "", text_km: "" }]);
  }

  function moveBullet(index, delta) {
    setBullets((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeBullet(index) {
    setBullets((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(values) {
    if (savingRef.current) return;
    const payload = {
      ...values,
      bullets: bullets
        .map((b) => ({ text_en: b.text_en.trim(), text_km: b.text_km.trim() }))
        .filter((b) => b.text_en || b.text_km),
    };
    savingRef.current = true;
    setSaving(true);
    try {
      if (isNew) await api.post("/experiences", payload);
      else await api.put(`/experiences/${record.id}`, payload);
      onClose();
      toast(isNew ? "Experience added" : "Changes saved");
      await load();
    } catch (err) {
      if (formRef.current) formRef.current.showError(err.message, err.fieldKey);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      title={t(isNew ? "Add experience" : "Edit experience")}
      subtitle={
        isNew
          ? t("Describe the role and add its bullet points.")
          : `Editing “${record.title_en || record.title_km}”`
      }
      size="xl"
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
        fields={FIELDS}
        initial={initial}
        isNew={isNew}
        onSubmit={handleSubmit}
      >
        <BulletsField
          bullets={bullets}
          onChange={updateBullet}
          onAdd={addBullet}
          onMove={moveBullet}
          onRemove={removeBullet}
        />
      </SchemaForm>
    </Modal>
  );
}
