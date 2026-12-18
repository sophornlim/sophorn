import { useEffect } from "react";

/** Scroll reveals for `.rv` blocks and split headings, plus the pointer-leaning text lean. */
export function useReveal(mainRef, deps) {
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(root.querySelectorAll(".rv, h2[data-split]"));
    let io = null;

    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("on"));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            const tall = e.boundingClientRect.height > innerHeight * 0.6;
            if (e.isIntersecting && (tall || e.intersectionRatio >= 0.16)) e.target.classList.add("on");
            else if (!e.isIntersecting) e.target.classList.remove("on");
          });
        },
        { threshold: [0, 0.16] }
      );
      targets.forEach((el) => io.observe(el));
    }

    let cleanupLean = () => {};
    const fine = matchMedia("(pointer:fine)").matches;
    if (!reduce && fine) {
      const nodes = Array.from(root.querySelectorAll(".wi"));
      if (nodes.length) {
        let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
        const paint = () => {
          nodes.forEach((n) => {
            const d = parseFloat(n.dataset.d) || 4;
            n.style.transform =
              `translate3d(${(cx * d).toFixed(2)}px,${(cy * d * 0.62).toFixed(2)}px,0) ` +
              `rotateX(${(cy * d * 0.09).toFixed(2)}deg) rotateY(${(-cx * d * 0.12).toFixed(2)}deg)`;
          });
        };
        const tick = () => {
          cx += (tx - cx) * 0.09;
          cy += (ty - cy) * 0.09;
          if (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) {
            paint();
            requestAnimationFrame(tick);
          } else {
            cx = tx;
            cy = ty;
            paint();
            running = false;
          }
        };
        const aim = (e) => {
          tx = (e.clientX / innerWidth - 0.5) * 2;
          ty = (e.clientY / innerHeight - 0.5) * 2;
          if (!running) {
            running = true;
            requestAnimationFrame(tick);
          }
        };
        const blur = () => {
          tx = 0;
          ty = 0;
          if (!running) {
            running = true;
            requestAnimationFrame(tick);
          }
        };
        addEventListener("pointermove", aim, { passive: true });
        addEventListener("blur", blur);
        cleanupLean = () => {
          removeEventListener("pointermove", aim);
          removeEventListener("blur", blur);
        };
      }
    }

    return () => {
      if (io) io.disconnect();
      cleanupLean();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Smooth 3D tilt for the hero portrait (fine pointers only, reduced motion respected). */
export function useHeroTilt(figRef) {
  useEffect(() => {
    const fig = figRef.current;
    if (!fig) return undefined;
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return undefined;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, rect = null;
    const paint = () => {
      fig.style.setProperty("--ry", (cx * 5.5).toFixed(2) + "deg");
      fig.style.setProperty("--rx", (-cy * 4.5).toFixed(2) + "deg");
      fig.style.setProperty("--px", (cx * -7).toFixed(2) + "px");
      fig.style.setProperty("--py", (cy * -5).toFixed(2) + "px");
    };
    const tick = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      paint();
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const onEnter = () => {
      rect = fig.getBoundingClientRect();
      fig.classList.add("is-tilting");
    };
    const onMove = (e) => {
      if (!rect) rect = fig.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const reset = () => {
      rect = null;
      tx = 0;
      ty = 0;
      fig.classList.remove("is-tilting");
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => { rect = null; };

    fig.addEventListener("pointerenter", onEnter);
    fig.addEventListener("pointermove", onMove, { passive: true });
    fig.addEventListener("pointerleave", reset);
    fig.addEventListener("pointercancel", reset);
    addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      fig.removeEventListener("pointerenter", onEnter);
      fig.removeEventListener("pointermove", onMove);
      fig.removeEventListener("pointerleave", reset);
      fig.removeEventListener("pointercancel", reset);
      removeEventListener("resize", onResize);
    };
  }, [figRef]);
}

/** Cinematic hero intro flag on <html> (desktop-capable, skipped for reduced motion). */
export function useHeroIntro() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;
    const rootEl = document.documentElement;
    rootEl.classList.add("hero-intro");
    const t = setTimeout(() => rootEl.classList.remove("hero-intro"), 1800);
    return () => {
      clearTimeout(t);
      rootEl.classList.remove("hero-intro");
    };
  }, []);
}
