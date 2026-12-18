/* Promise-based confirmation dialog: const ok = await confirm({ title, message }). */
import { createContext, useCallback, useContext, useRef, useState } from "react";
import Modal from "./Modal.jsx";
import { t } from "../i18n/index.js";

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [options, setOptions] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback((opts) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setOptions(opts || {});
    });
  }, []);

  const finish = useCallback((value) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setOptions(null);
    if (resolve) resolve(value);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options ? <ConfirmModal options={options} onDone={finish} /> : null}
    </ConfirmContext.Provider>
  );
}

function ConfirmModal({ options, onDone }) {
  const { title, message, confirmLabel = "Delete", cancelLabel = "Cancel", danger = true } = options;
  const answeredRef = useRef(false);

  const done = (value) => {
    if (answeredRef.current) return;
    answeredRef.current = true;
    onDone(value);
  };

  return (
    <Modal
      title={t(title)}
      size="sm"
      onClose={() => done(false)}
      footer={[
        <button key="cancel" className="btn btn-ghost" type="button" onClick={() => done(false)}>
          {t(cancelLabel)}
        </button>,
        <button
          key="confirm"
          className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
          type="button"
          autoFocus
          data-autofocus
          onClick={() => done(true)}
        >
          {t(confirmLabel)}
        </button>,
      ]}
    >
      <p className="confirm-msg">{t(message)}</p>
    </Modal>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
