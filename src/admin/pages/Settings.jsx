/* Site settings editor: tabs for each settings group, fields grouped into blocks. */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { SETTINGS_TABS } from "../config/schema.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import SchemaForm, { useStableId } from "../components/SchemaForm.jsx";
import { useToast } from "../components/Toast.jsx";
import { ErrorBlock, LoadingBlock, PageHeader } from "../components/ui.jsx";

function getPath(obj, path) {
  return path.split(".").reduce((acc, key) => (acc && typeof acc === "object" ? acc[key] : undefined), obj);
}

function setPath(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== "object") cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

/* Flatten all blocks of a settings tab into form fields with unique keys. */
function tabFields(tab) {
  const out = [];
  const showSections = tab.blocks.length > 1;
  for (const block of tab.blocks) {
    for (const field of block.fields) {
      const path = block.prefix ? `${block.prefix}.${field.key}` : field.key;
      out.push({
        ...field,
        key: path.replace(/[^a-zA-Z0-9_]/g, "__"),
        path,
        section: showSections ? block.title : null,
        sectionNote: showSections ? block.note || null : null,
      });
    }
  }
  return out;
}

function buildInitial(fields, group) {
  const initial = {};
  for (const field of fields) {
    const value = getPath(group || {}, field.path);
    initial[field.key] = value === undefined || value === null ? "" : value;
  }
  return initial;
}

export default function SettingsPage({ param }) {
  const [activeKey, setActiveKey] = useState(() =>
    SETTINGS_TABS.some((tab) => tab.key === param) ? param : SETTINGS_TABS[0].key
  );
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paneSeq, setPaneSeq] = useState(0);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/settings");
      setSettings(res);
    } catch (err) {
      if (err.status !== 401) setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  function switchTab(key) {
    if (!SETTINGS_TABS.some((tab) => tab.key === key)) return;
    setActiveKey(key);
    history.replaceState(null, "", `#/settings/${key}`);
    setPaneSeq((seq) => seq + 1);
  }

  const tab = SETTINGS_TABS.find((item) => item.key === activeKey);

  return (
    <div className="view">
      <PageHeader
        title="Site settings"
        subtitle="Edit the text, headings and links that frame the site. Changes appear on the public pages immediately after saving."
        actions={
          <a className="btn btn-ghost" href="/" target="_blank" rel="noopener">
            <Icon name="external" />
            {t("Preview site")}
          </a>
        }
      />

      <div className="settings-tabs" role="tablist" aria-label={t("Settings groups")}>
        {SETTINGS_TABS.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              className={`settings-tab${active ? " is-active" : ""}`}
              type="button"
              role="tab"
              aria-selected={active ? "true" : "false"}
              onClick={() => switchTab(item.key)}
            >
              <Icon name={item.icon} />
              <span>{t(item.label)}</span>
            </button>
          );
        })}
      </div>

      <div className="settings-host">
        {loading ? (
          <LoadingBlock label="Loading settings…" />
        ) : error ? (
          <ErrorBlock message={error} onRetry={loadSettings} />
        ) : settings && tab ? (
          <SettingsPane
            key={`${activeKey}:${paneSeq}`}
            tab={tab}
            group={settings[tab.key] || {}}
            onSaved={(saved) => setSettings((prev) => ({ ...(prev || {}), [tab.key]: saved }))}
          />
        ) : null}
      </div>
    </div>
  );
}

function SettingsPane({ tab, group, onSaved }) {
  const toast = useToast();
  const formId = useStableId("form");
  const formRef = useRef(null);
  const [formVersion, setFormVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const fields = tabFields(tab);
  const initial = buildInitial(fields, group);

  const handleDirty = useCallback(() => setDirty(true), []);

  async function handleSubmit(values) {
    if (savingRef.current) return;
    const payload = {};
    for (const field of fields) setPath(payload, field.path, values[field.key]);

    savingRef.current = true;
    setSaving(true);
    try {
      const res = await api.put(`/settings/${tab.key}`, payload);
      const saved = (res && res.value) || payload;
      toast(`${tab.label} saved`);
      onSaved(saved);
      setDirty(false);
      setFormVersion((version) => version + 1);
    } catch (err) {
      if (formRef.current) formRef.current.showError(err.message, err.fieldKey);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function discard() {
    setDirty(false);
    setFormVersion((version) => version + 1);
    toast("Changes discarded", "info");
  }

  return (
    <div className="settings-pane">
      <div className="settings-intro">
        <div className="settings-intro-ic">
          <Icon name={tab.icon} />
        </div>
        <div>
          <h2>{t(tab.label)}</h2>
          <p>{t(tab.description)}</p>
        </div>
      </div>

      <SchemaForm
        key={formVersion}
        ref={formRef}
        id={formId}
        fields={fields}
        initial={initial}
        isNew={false}
        className="settings-form"
        onSubmit={handleSubmit}
        onDirty={handleDirty}
      />

      <div className="save-bar">
        <div className="save-bar-info">
          <span className={`save-state${dirty ? " is-dirty" : ""}`}>
            {dirty ? t("Unsaved changes") : t("All changes saved.")}
          </span>
        </div>
        <div className="save-bar-actions">
          <button className="btn btn-ghost" type="button" onClick={discard}>
            {t("Discard changes")}
          </button>
          <button className="btn btn-primary" type="submit" form={formId} disabled={saving}>
            <Icon name="check" />
            <span>{saving ? t("Saving…") : t("Save changes")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
