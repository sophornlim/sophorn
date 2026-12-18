import { useMemo, useRef, useState } from "react";
import PhotoPop from "./PhotoPop.jsx";
import { assetUrl } from "../lib/content.js";

const WINDOW = 5;

export default function Coverflow({ photos, t }) {
  const items = useMemo(
    () =>
      (photos || []).map((p) => {
        const thumb = assetUrl(p.thumb_url || p.large_url, "");
        const large = assetUrl(p.large_url || p.thumb_url, thumb);
        return { thumb, large, alt: p.alt || p.caption || "" };
      }),
    [photos]
  );
  const total = items.length;
  const [active, setActive] = useState(0);
  const photoRef = useRef(null);

  const offsetFor = (index) => {
    let diff = index - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const move = (delta) => {
    if (!total) return;
    setActive((active + delta + total) % total);
  };

  return (
    <div className="gallery-coverflow">
      <div className="gallery-stage">
        <button className="gallery-btn gallery-prev" type="button" aria-label={t("Previous slide")} onClick={() => move(-1)}>
          &#9664;
        </button>
        <div className="gallery-track">
          {items.map((item, idx) => {
            const off = offsetFor(idx);
            const dist = Math.abs(off);
            const shown = dist <= WINDOW;
            const x = Math.max(-(WINDOW + 0.4), Math.min(WINDOW + 0.4, off));
            const s = dist === 0 ? 1 : Math.max(0.46, 1 - Math.min(dist, WINDOW) * 0.11);
            const o = shown ? (dist === 0 ? 1 : Math.max(0.55, 1 - dist * 0.09)) : 0;
            const z = shown ? 30 - dist : 1;
            return (
              <div
                key={idx}
                className={`gallery-item${dist === 0 ? " active" : ""}`}
                data-large={item.large}
                aria-hidden={shown ? undefined : "true"}
                style={{
                  "--x": String(x),
                  "--s": s.toFixed(3),
                  "--o": shown ? o.toFixed(3) : "0",
                  "--z": String(z),
                  pointerEvents: shown ? undefined : "none",
                }}
                onClick={(e) => {
                  if (idx !== active) setActive(idx);
                  if (photoRef.current) photoRef.current.open(item.large, item.alt, e.currentTarget);
                }}
              >
                <img src={item.thumb} alt={item.alt} loading="lazy" decoding="async" />
              </div>
            );
          })}
        </div>
        <button className="gallery-btn gallery-next" type="button" aria-label={t("Next slide")} onClick={() => move(1)}>
          &#9654;
        </button>
      </div>
      <div className="coverflow-dots" id="coverflowDots" role="tablist" aria-label={t("Gallery slides")}>
        {items.map((_item, idx) => (
          <button
            key={idx}
            type="button"
            className="coverflow-dot"
            role="tab"
            data-index={idx}
            aria-selected={idx === active ? "true" : "false"}
            aria-label={t("Go to slide {n}").replace("{n}", String(idx + 1))}
            onClick={() => setActive(idx)}
          />
        ))}
      </div>
      <PhotoPop ref={photoRef} t={t} />
    </div>
  );
}
