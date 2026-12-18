/* Toast notifications rendered into the #toasts portal host. */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";
import { t } from "../i18n/index.js";

const ToastContext = createContext(() => {});
let toastSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const leaving = useRef(new Set());

  const dismiss = useCallback((id) => {
    if (leaving.current.has(id)) return;
    leaving.current.add(id);
    setToasts((prev) => prev.map((item) => (item.id === id ? { ...item, out: true } : item)));
    setTimeout(() => {
      leaving.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 250);
  }, []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = ++toastSeq;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismiss(id), type === "error" ? 6000 : 3500);
    },
    [dismiss]
  );

  const value = useMemo(() => toast, [toast]);
  const host = typeof document !== "undefined" ? document.getElementById("toasts") : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {host
        ? createPortal(
            toasts.map((item) => (
              <div key={item.id} className={`toast toast-${item.type}${item.out ? " toast-out" : ""}`} role="status">
                <span className="toast-ic">
                  <Icon name={item.type === "error" ? "x" : item.type === "info" ? "bulb" : "check"} />
                </span>
                <span className="toast-msg">{t(item.message)}</span>
                <button className="toast-x" type="button" aria-label={t("Dismiss")} onClick={() => dismiss(item.id)}>
                  <Icon name="x" />
                </button>
              </div>
            )),
            host
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
