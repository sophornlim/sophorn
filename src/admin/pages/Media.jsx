/* Media library: upload (click or drag & drop), preview, copy URL, delete. */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { formatBytes, formatDate } from "../../shared/format.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "../components/ui.jsx";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const MAX_BYTES = 15 * 1024 * 1024;

export default function MediaPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);

  const fileRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const uploadingRef = useRef(false);

  const load = useCallback(async () => {
    if (!itemsRef.current.length) setLoading(true);
    try {
      const rows = await api.get("/media");
      setItems(Array.isArray(rows) ? rows : []);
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

  function openFilePicker() {
    if (fileRef.current) fileRef.current.click();
  }

  async function uploadFiles(files) {
    if (uploadingRef.current) return;
    uploadingRef.current = true;
    setUploading(true);
    let ok = 0;
    const failures = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgress(`Uploading ${i + 1} of ${files.length}…`);
      if (file.size > MAX_BYTES) {
        failures.push(`${file.name}: larger than 15 MB`);
        continue;
      }
      try {
        const fd = new FormData();
        fd.append("file", file);
        await api.upload("/media/upload", fd);
        ok += 1;
      } catch (err) {
        failures.push(`${file.name}: ${err.message}`);
      }
    }
    uploadingRef.current = false;
    setUploading(false);
    setProgress("");
    if (ok) toast(`${ok} image${ok === 1 ? "" : "s"} uploaded`);
    for (const failure of failures) toast(failure, "error");
    await load();
  }

  function handleFileChange(e) {
    const input = e.target;
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length) uploadFiles(files);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter((file) =>
      String(file.type || "").startsWith("image/")
    );
    if (files.length) uploadFiles(files);
    else toast("No image files found in the drop.", "error");
  }

  async function copyUrl(url) {
    const absolute = new URL(url, location.origin).href;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(absolute);
      } else {
        const ta = document.createElement("textarea");
        ta.value = absolute;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      toast("Image URL copied");
    } catch (_) {
      toast("Could not copy automatically — select the URL and copy it manually.", "error");
    }
  }

  async function removeItem(item) {
    const name = item.original_name || item.filename;
    const ok = await confirm({
      title: "Delete image?",
      message: `“${name}” will be removed from the library and deleted from disk. Any content still pointing to this image will show a broken image until it is updated. This cannot be undone.`,
      confirmLabel: "Delete image",
    });
    if (!ok) return;
    try {
      await api.del(`/media/${item.id}`);
      toast(`Deleted “${name}”`);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setPreview((prev) => (prev && prev.id === item.id ? null : prev));
    } catch (err) {
      toast(err.message, "error");
    }
  }

  let hostBody = null;
  if (loading) {
    hostBody = <LoadingBlock label="Loading media…" />;
  } else if (error) {
    hostBody = <ErrorBlock message={error} onRetry={() => load()} />;
  } else if (!items.length) {
    hostBody = (
      <EmptyState
        icon="folder"
        title="No images yet"
        text="Upload an image above — it will then be selectable from any image field."
      />
    );
  } else {
    hostBody = (
      <div className="media-grid">
        {items.map((item) => {
          const name = item.original_name || item.filename;
          return (
            <article className="media-card" key={item.id ?? item.url}>
              <button
                className="media-thumb"
                type="button"
                title={t("Preview image")}
                aria-label={`${t("Preview")} ${name}`}
                onClick={() => setPreview(item)}
              >
                <img src={item.url} alt={item.original_name || ""} loading="lazy" />
              </button>
              <div className="media-info">
                <p className="media-name" title={name}>
                  {name}
                </p>
                <p className="media-meta">{`${formatBytes(item.size_bytes)} · ${formatDate(item.created_at, false)}`}</p>
              </div>
              <div className="media-actions">
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => copyUrl(item.url)}>
                  <Icon name="copy" />
                  {t("Copy URL")}
                </button>
                <button
                  className="icon-btn danger"
                  type="button"
                  title={t("Delete image")}
                  aria-label={t("Delete image")}
                  onClick={() => removeItem(item)}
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
        title="Media library"
        subtitle="Uploaded images available to every image field across the site. Files are stored in /uploads."
        actions={
          <button className="btn btn-primary" type="button" disabled={uploading} onClick={openFilePicker}>
            <Icon name="upload" />
            {t("Upload images")}
          </button>
        }
      />

      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={handleFileChange}
      />

      <div
        className={`upload-zone${dragging ? " is-dragging" : ""}`}
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={handleDrop}
      >
        <span className="upload-ic">
          <Icon name="upload" />
        </span>
        <div className="upload-copy">
          <strong>{t("Drop images here or click to browse")}</strong>
          <span>
            {t("JPG, PNG, WebP, GIF or AVIF · up to 15 MB per image · multiple files allowed")}
          </span>
        </div>
        <span className="upload-progress">{progress}</span>
      </div>

      <div className="media-host">{hostBody}</div>

      {preview ? (
        <Modal
          title={preview.original_name || preview.filename}
          subtitle={`${formatBytes(preview.size_bytes)} · uploaded ${formatDate(preview.created_at)}`}
          size="lg"
          onClose={() => setPreview(null)}
          footer={[
            <button key="close" className="btn btn-ghost" type="button" onClick={() => setPreview(null)}>
              {t("Close")}
            </button>,
            <button key="copy" className="btn btn-primary" type="button" onClick={() => copyUrl(preview.url)}>
              <Icon name="copy" />
              {t("Copy URL")}
            </button>,
          ]}
        >
          <div className="media-preview">
            <img src={preview.url} alt={preview.original_name || ""} />
            <code className="media-url">{preview.url}</code>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
