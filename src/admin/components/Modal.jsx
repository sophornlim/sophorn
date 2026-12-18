/* Accessible modal dialog rendered into the #modal-root portal host. */
import { Fragment, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";
import { t } from "../i18n/index.js";

/* Stack of open modals so Escape closes only the top-most dialog. */
const modalStack = [];
let modalSeq = 0;

if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalStack.length) {
      e.preventDefault();
      modalStack[modalStack.length - 1].close();
    }
  });
}

export default function Modal({ title, subtitle, size = "md", className = "", onClose, footer, children }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const entry = {
      id: ++modalSeq,
      close: () => {
        if (closeRef.current) closeRef.current();
      },
    };
    modalStack.push(entry);

    const raf = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const target =
        dialog.querySelector("[data-autofocus], [autofocus]") ||
        dialog.querySelector("input:not([type=checkbox]),textarea,select") ||
        dialog.querySelector(".modal-head .icon-btn");
      try {
        if (target) target.focus();
      } catch (_) {
        /* focus is best-effort */
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      const idx = modalStack.indexOf(entry);
      if (idx >= 0) modalStack.splice(idx, 1);
    };
  }, []);

  const footerList = (Array.isArray(footer) ? footer : footer ? [footer] : []).filter(Boolean);
  const hasFooter = footerList.length > 0;
  const host = typeof document !== "undefined" ? document.getElementById("modal-root") : null;
  if (!host) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div ref={dialogRef} className={`modal modal-${size} ${className}`.trim()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="modal-title">
            <h3>{title}</h3>
            {subtitle ? <p className="modal-sub">{subtitle}</p> : null}
          </div>
          <button className="icon-btn" type="button" aria-label={t("Close")} onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {hasFooter ? (
          <div className="modal-foot">
            {footerList.length === 1 ? footerList[0] : footerList.map((item, i) => <Fragment key={i}>{item}</Fragment>)}
          </div>
        ) : null}
      </div>
    </div>,
    host
  );
}
