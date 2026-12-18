import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

/**
 * Shared gallery photo viewer (coverflow). Exposes `open(src, alt, card)` via ref.
 */
const PhotoPop = forwardRef(function PhotoPop({ t }, ref) {
  const dlgRef = useRef(null);
  const imgRef = useRef(null);
  const stateRef = useRef({ closing: false, lastCard: null, timer: 0 });
  const reduceRef = useRef(false);

  useEffect(() => {
    reduceRef.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => clearTimeout(stateRef.current.timer);
  }, []);

  const close = () => {
    const dlg = dlgRef.current;
    const st = stateRef.current;
    if (!dlg || !dlg.open || st.closing) return;
    st.closing = true;
    if (reduceRef.current) {
      dlg.close();
      return;
    }
    dlg.classList.add("is-closing");
    st.timer = setTimeout(() => {
      if (dlg.open && dlg.classList.contains("is-closing")) dlg.close();
    }, 180);
  };

  useImperativeHandle(ref, () => ({
    open(src, alt, card) {
      if (!src) return;
      const dlg = dlgRef.current;
      const img = imgRef.current;
      const st = stateRef.current;
      if (!dlg || !img) return;
      img.src = src;
      img.alt = alt || "";
      st.lastCard = card || null;
      st.closing = false;
      dlg.classList.remove("is-closing");
      if (!dlg.open) dlg.showModal();
      try {
        dlg.focus({ preventScroll: true });
      } catch (_) {
        dlg.focus();
      }
    },
  }));

  const onClose = () => {
    const dlg = dlgRef.current;
    const img = imgRef.current;
    const st = stateRef.current;
    if (dlg) dlg.classList.remove("is-closing");
    st.closing = false;
    if (img) img.removeAttribute("src");
    if (st.lastCard) {
      const back = st.lastCard;
      st.lastCard = null;
      try {
        back.focus({ preventScroll: true });
      } catch (_) {
        back.focus();
      }
    }
  };

  return (
    <dialog
      ref={dlgRef}
      className="photo-pop"
      tabIndex={-1}
      aria-label={t("Gallery photo")}
      onClick={(e) => {
        if (e.target === dlgRef.current) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClose}
    >
      <img ref={imgRef} alt="" />
      <button
        type="button"
        className="photo-pop-close"
        aria-label={t("Close photo")}
        onClick={(e) => {
          e.stopPropagation();
          close();
        }}
      >
        ×
      </button>
    </dialog>
  );
});

export default PhotoPop;
