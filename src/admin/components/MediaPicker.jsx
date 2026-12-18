/* Modal image picker backed by the media library. */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { formatBytes } from "../../shared/format.js";
import { t } from "../i18n/index.js";
import Icon from "./Icon.jsx";
import Modal from "./Modal.jsx";
import { useToast } from "./Toast.jsx";
import { EmptyState, ErrorBlock, LoadingBlock } from "./ui.jsx";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

function normalizeUrl(url) {
  return String(url || "").replace(/^\/+/, "");
}

export default function MediaPickerModal({ current = "", onSelect, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await api.get("/media");
      setItems(Array.isArray(rows) ? rows : []);
    } catch (err) {
      if (err.status !== 401) setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function select(url) {
    if (onSelect) onSelect(url);
    if (onClose) onClose();
  }

  async function handleFile(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    if (!file) return;
    setUploading(true);
    setStatus(t("Uploading…"));
    try {
      const fd = new FormData();
      fd.append("file", file);
      const uploaded = await api.upload("/media/upload", fd);
      setItems((prev) => [uploaded, ...prev]);
      toast(`Uploaded “${uploaded.original_name}”`);
      setStatus("");
      select(uploaded.url);
    } catch (err) {
      setStatus("");
      if (err.status !== 401) toast(err.message, "error");
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  return (
    <Modal
      title={t("Choose an image")}
      subtitle={t("Pick from the media library or upload a new file (JPG, PNG, WebP, GIF, AVIF · up to 15 MB).")}
      size="lg"
      onClose={onClose}
      footer={
        <button className="btn btn-ghost" type="button" onClick={onClose}>
          {t("Cancel")}
        </button>
      }
    >
      <div className="picker">
        <div className="picker-bar">
          <button
            className="btn btn-ghost"
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current && fileRef.current.click()}
          >
            <Icon name="upload" />
            {t("Upload new image")}
          </button>
          <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={handleFile} />
          <div className="picker-status">{status}</div>
        </div>
        <div className="picker-grid">
          {loading ? (
            <LoadingBlock label="Loading images…" />
          ) : error ? (
            <ErrorBlock message={error} onRetry={load} />
          ) : !items.length ? (
            <EmptyState
              icon="image"
              title="No images yet"
              text="Upload your first image to use it in the content."
            />
          ) : (
            items.map((item, index) => {
              const isCurrent = current && normalizeUrl(current) === item.url;
              return (
                <button
                  key={item.id ?? item.url ?? index}
                  className={`picker-item${isCurrent ? " is-current" : ""}`}
                  type="button"
                  title={`${item.original_name || item.filename} · ${formatBytes(item.size_bytes)}`}
                  onClick={() => select(item.url)}
                >
                  <span className="picker-thumb">
                    <img src={item.url} alt={item.original_name || ""} loading="lazy" />
                  </span>
                  <span className="picker-name">{item.original_name || item.filename}</span>
                  {isCurrent ? (
                    <span className="picker-current">
                      <Icon name="check" />
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
