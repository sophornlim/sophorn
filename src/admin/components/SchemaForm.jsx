/* Schema-driven React form used by every editor in the admin panel.
   Mirrors the legacy buildForm behaviour: typed fields, validation,
   field-level errors, slug auto-generation, image picker and checkbox switches. */
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import { dateOnly } from "../../shared/format.js";
import { t } from "../i18n/index.js";
import Icon from "./Icon.jsx";
import MediaPickerModal from "./MediaPicker.jsx";

export class FormError extends Error {
  constructor(message, fieldKey) {
    super(message);
    this.name = "FormError";
    this.fieldKey = fieldKey || null;
  }
}

export function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

let uid = 0;
function nextId(prefix) {
  uid += 1;
  return `${prefix}_${uid}`;
}

/** Stable HTML id for the lifetime of one mounted component (used for form ids and labels). */
export function useStableId(prefix = "fld") {
  const ref = useRef(null);
  if (ref.current === null) ref.current = nextId(prefix);
  return ref.current;
}

/* Translate the label text but keep the "(EN)" / "(KM)" language suffix intact. */
function fieldLabel(field) {
  const raw = String(field.label || "");
  const match = raw.match(/^(.*?)\s*\((EN|KM)\)\s*$/);
  if (match) return `${t(match[1])} (${match[2]})`;
  return t(raw);
}

function initialValue(field, raw) {
  if (field.type === "checkbox") return raw === undefined ? Boolean(field.default) : Boolean(raw);
  if (field.type === "date") return dateOnly(raw);
  if (field.type === "textarea") return raw === undefined || raw === null ? "" : String(raw);
  if (field.type === "select" || field.type === "image" || field.type === "slug") {
    return raw === undefined || raw === null ? "" : String(raw);
  }
  if (raw === undefined || raw === null) {
    return field.default === undefined || field.default === null ? "" : String(field.default);
  }
  return String(raw);
}

function resolveOptions(field, related) {
  if (Array.isArray(field.options)) return field.options;
  if (!field.optionsFrom) return [];
  const rows = related[field.optionsFrom] || [];
  const valueKey = field.optionValue || "id";
  const labelFn = typeof field.optionLabel === "function" ? field.optionLabel : (r) => r[field.optionLabel || "name"];
  return rows.map((r) => ({
    value: String(r[valueKey]),
    label: String(labelFn(r) ?? r[valueKey]),
  }));
}

function normalizeAsset(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (/^(https?:)?\/\//i.test(s) || s.startsWith("/") || s.startsWith("data:")) return s;
  return "/" + s;
}

/* ========================================================================== */
/*  Image control with media-library picker                                   */
/* ========================================================================== */

function ImageControl({ id, field, value, onChange, inputRef }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const current = String(value ?? "");
  const src = normalizeAsset(current.trim());

  return (
    <div className="img-field">
      <div className="img-preview">
        {src ? <img src={src} alt="" /> : <Icon name="image" />}
      </div>
      <div className="img-controls">
        <input
          ref={inputRef}
          type="text"
          id={id}
          value={current}
          placeholder="uploads/… or Photos/…"
          autoComplete="off"
          onChange={(e) => onChange(field, e.target.value)}
        />
        <div className="img-actions">
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => setPickerOpen(true)}>
            <Icon name="folder" />
            {t("Choose image")}
          </button>
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => onChange(field, "")}>
            {t("Clear")}
          </button>
        </div>
      </div>
      {pickerOpen ? (
        <MediaPickerModal
          current={current}
          onSelect={(url) => onChange(field, url)}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </div>
  );
}

/* ========================================================================== */
/*  One field (label, control, hint, error)                                   */
/* ========================================================================== */

function Field({ field, value, error, related, onChange, onSlugManual, registerWrap, registerInput }) {
  const id = useStableId("fld");
  const required = Array.isArray(field.required) && field.required.includes(field.key);
  const classes = ["field"];
  if (field.width === "full") classes.push("field-full");
  if (field.type === "checkbox") classes.push("field-check");
  if (field.type === "image") classes.push("field-image");
  if (error) classes.push("has-error");

  const hint = field.hint ? <p className="hint">{t(field.hint)}</p> : null;
  const errorEl = (
    <p className="field-error" hidden={!error}>
      {error || ""}
    </p>
  );

  let control = null;

  if (field.type === "checkbox") {
    return (
      <div ref={registerWrap} className={classes.join(" ")} data-key={field.key}>
        <label className="switch" htmlFor={id}>
          <input
            ref={registerInput}
            type="checkbox"
            id={id}
            checked={Boolean(value)}
            onChange={(e) => onChange(field, e.target.checked)}
          />
          <span className="switch-track" aria-hidden="true">
            <span className="switch-thumb" />
          </span>
          <span className="switch-label">{t(field.label)}</span>
        </label>
        {hint}
        {errorEl}
      </div>
    );
  }

  if (field.type === "textarea") {
    control = (
      <textarea
        ref={registerInput}
        id={id}
        rows={field.rows || 3}
        placeholder={field.placeholder ? t(field.placeholder) : undefined}
        lang={field.lang || undefined}
        spellCheck={field.lang === "km" ? false : true}
        value={String(value ?? "")}
        onChange={(e) => onChange(field, e.target.value)}
      />
    );
  } else if (field.type === "select") {
    const options = resolveOptions(field, related);
    const val = String(value ?? "");
    const matched = options.some((opt) => String(opt.value) === val);
    control = (
      <select ref={registerInput} id={id} value={val} onChange={(e) => onChange(field, e.target.value)}>
        <option value="">{t(field.placeholder || "— Select —")}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {val && !matched ? <option value={val}>{val}</option> : null}
      </select>
    );
  } else if (field.type === "image") {
    control = <ImageControl id={id} field={field} value={value} onChange={onChange} inputRef={registerInput} />;
  } else if (field.type === "slug") {
    control = (
      <input
        ref={registerInput}
        type="text"
        id={id}
        value={String(value ?? "")}
        placeholder={t(field.placeholder || "lowercase-with-dashes")}
        autoComplete="off"
        spellCheck={false}
        inputMode="url"
        onChange={(e) => {
          if (onSlugManual) onSlugManual(field.key);
          onChange(field, e.target.value);
        }}
      />
    );
  } else {
    const type =
      field.type === "number"
        ? "number"
        : field.type === "date"
          ? "date"
          : field.type === "email"
            ? "email"
            : field.type === "tel"
              ? "tel"
              : "text";
    control = (
      <input
        ref={registerInput}
        type={type}
        id={id}
        value={String(value ?? "")}
        placeholder={field.placeholder ? t(field.placeholder) : undefined}
        autoComplete="off"
        lang={field.lang || undefined}
        dir={field.lang === "km" ? "auto" : undefined}
        min={field.min ?? undefined}
        max={field.max ?? undefined}
        maxLength={field.maxlength ?? undefined}
        inputMode={field.type === "number" ? "numeric" : undefined}
        onChange={(e) => onChange(field, e.target.value)}
      />
    );
  }

  return (
    <div ref={registerWrap} className={classes.join(" ")} data-key={field.key}>
      <label className="field-label" htmlFor={id}>
        {fieldLabel(field)}
        {required ? (
          <span className="req" title={t("Required")}>
            *
          </span>
        ) : null}
      </label>
      {control}
      {hint}
      {errorEl}
    </div>
  );
}

/* ========================================================================== */
/*  SchemaForm                                                                */
/* ========================================================================== */

const SchemaForm = forwardRef(function SchemaForm(
  { id, fields, initial = {}, related = {}, isNew = false, onSubmit, onDirty, className = "", children },
  ref
) {
  const generatedId = useStableId("form");
  const formId = id || generatedId;

  const [values, setValues] = useState(() => {
    const out = {};
    for (const field of fields) out[field.key] = initialValue(field, initial[field.key]);
    return out;
  });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");

  const valuesRef = useRef(values);
  valuesRef.current = values;

  const autoSlugRef = useRef(null);
  if (autoSlugRef.current === null) {
    const map = {};
    for (const field of fields) {
      if (field.type === "slug" && field.autoFrom) {
        map[field.key] = isNew && !initialValue(field, initial[field.key]);
      }
    }
    autoSlugRef.current = map;
  }

  const wrapsRef = useRef({});
  const inputsRef = useRef({});
  const bannerRef = useRef(null);

  const clearErrors = useCallback(() => {
    setErrors({});
    setBanner("");
  }, []);

  const handleChange = useCallback(
    (field, value) => {
      const nextValues = { ...valuesRef.current, [field.key]: value };
      if (field.type !== "slug" && autoSlugRef.current) {
        for (const other of fields) {
          if (other.type === "slug" && other.autoFrom === field.key && autoSlugRef.current[other.key]) {
            nextValues[other.key] = slugify(value);
          }
        }
      }
      valuesRef.current = nextValues;
      setValues(nextValues);
      setErrors((prev) => {
        if (!prev[field.key]) return prev;
        const next = { ...prev };
        delete next[field.key];
        return next;
      });
      setBanner("");
      if (onDirty) onDirty();
    },
    [fields, onDirty]
  );

  const handleSlugManual = useCallback((fieldKey) => {
    if (autoSlugRef.current) autoSlugRef.current[fieldKey] = false;
  }, []);

  const showError = useCallback(
    (message, fieldKey) => {
      setErrors({});
      setBanner("");
      const hasField = fieldKey && fields.some((f) => f.key === fieldKey);
      if (hasField) {
        setErrors({ [fieldKey]: message });
        requestAnimationFrame(() => {
          const wrap = wrapsRef.current[fieldKey];
          if (wrap) wrap.scrollIntoView({ block: "center", behavior: "smooth" });
          const target = inputsRef.current[fieldKey];
          if (target && typeof target.focus === "function") {
            try {
              target.focus();
            } catch (_) {
              /* focus is best-effort */
            }
          }
        });
      } else {
        const text = message || "Please check the form and try again.";
        setBanner(text);
        requestAnimationFrame(() => {
          if (bannerRef.current) bannerRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
    },
    [fields]
  );

  const read = useCallback(() => {
    setErrors({});
    setBanner("");
    const vals = valuesRef.current;
    const out = {};
    for (const field of fields) {
      const current = vals[field.key];
      let value;
      if (field.type === "checkbox") {
        value = Boolean(current);
      } else if (field.type === "number") {
        const raw = String(current ?? "").trim();
        if (raw === "") value = "";
        else {
          const n = Number(raw);
          value = Number.isFinite(n) ? n : raw;
        }
      } else if (field.type === "textarea") {
        value = String(current ?? "").trim();
      } else if (field.type === "select") {
        value = String(current ?? "");
      } else if (field.type === "image") {
        value = String(current ?? "").trim();
      } else if (field.type === "slug") {
        value = String(current ?? "").trim().toLowerCase();
      } else {
        value = String(current ?? "").trim();
      }

      const label = String(field.label || "").replace(/\s*\((EN|KM)\)\s*$/i, "");
      if (field.type === "number") {
        if (value === "") throw new FormError(`${label} is required and must be a number.`, field.key);
        if (typeof value !== "number") throw new FormError(`${label} must be a number.`, field.key);
        if (field.min !== undefined && value < field.min) {
          throw new FormError(`${label} must be at least ${field.min}.`, field.key);
        }
        if (field.max !== undefined && value > field.max) {
          throw new FormError(`${label} must be at most ${field.max}.`, field.key);
        }
      }
      const isRequired = Array.isArray(field.required) && field.required.includes(field.key);
      if (isRequired && (value === "" || value === null || value === undefined)) {
        throw new FormError(`${label} is required.`, field.key);
      }
      if (field.type === "slug" && value && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
        throw new FormError("Slug may only contain lowercase letters, numbers and single dashes.", field.key);
      }
      if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        throw new FormError("Enter a valid email address.", field.key);
      }
      out[field.key] = value;
    }
    return out;
  }, [fields]);

  useImperativeHandle(ref, () => ({ read, showError, clearErrors }), [read, showError, clearErrors]);

  const handleSubmit = (e) => {
    e.preventDefault();
    let out;
    try {
      out = read();
    } catch (err) {
      showError(err.message, err && err.fieldKey);
      return;
    }
    if (onSubmit) onSubmit(out);
  };

  const nodes = [];
  let currentSection = null;
  fields.forEach((field, index) => {
    if (field.section && field.section !== currentSection) {
      currentSection = field.section;
      nodes.push(
        <div className="form-section" key={`section-${index}-${field.key}`}>
          <h3>{t(field.section)}</h3>
          {field.sectionNote ? <p>{t(field.sectionNote)}</p> : null}
        </div>
      );
    }
    nodes.push(
      <Field
        key={field.key}
        field={field}
        value={values[field.key]}
        error={errors[field.key]}
        related={related}
        onChange={handleChange}
        onSlugManual={handleSlugManual}
        registerWrap={(el) => {
          if (el) wrapsRef.current[field.key] = el;
          else delete wrapsRef.current[field.key];
        }}
        registerInput={(el) => {
          if (el) inputsRef.current[field.key] = el;
          else delete inputsRef.current[field.key];
        }}
      />
    );
  });

  return (
    <form id={formId} className={`form-grid ${className}`.trim()} noValidate onSubmit={handleSubmit}>
      <div className="form-error" role="alert" ref={bannerRef} hidden={!banner}>
        {banner}
      </div>
      {nodes}
      {children}
    </form>
  );
});

export default SchemaForm;
