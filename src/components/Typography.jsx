import { Fragment, useMemo } from "react";

/** Section heading whose words rise in one after another (`.w > .wi`). */
export function SplitHeading({ text, className = "", ...rest }) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  return (
    <h2 data-split="" className={className} {...rest}>
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="w" style={{ "--i": i }}>
            <span className="wi" data-d={(3 + (i / Math.max(1, words.length - 1)) * 8).toFixed(1)}>{word}</span>
          </span>
        </Fragment>
      ))}
    </h2>
  );
}

function graphemes(word, lang) {
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter(lang === "km" ? "km" : "en", { granularity: "grapheme" });
      return Array.from(seg.segment(word), (s) => s.segment);
    }
  } catch (_) {}
  return Array.from(word);
}

/** Hero headline: two lines split into words + grapheme clusters (`.wordw > .w > .wi`). */
export function HeroLines({ line1, line2, lang }) {
  const built = useMemo(() => {
    const lineWords = [line1, line2].map((t) => String(t || "").trim().split(/\s+/).filter(Boolean));
    const total = Math.max(1, lineWords.flat().reduce((n, w) => n + w.replace(/\s/g, "").length, 0));
    let heroIndex = 0;
    return lineWords.map((words) =>
      words.map((word) =>
        graphemes(word, lang).map((ch) => {
          const a = Math.random() * Math.PI * 2;
          const r = 14 + Math.random() * 24;
          const w = {
            "--dx": (Math.cos(a) * r).toFixed(1),
            "--dy": (Math.sin(a) * r * 0.7 + 14).toFixed(1),
            "--rot": ((Math.random() * 2 - 1) * 16).toFixed(1),
            "--sc": (1.12 + Math.random() * 0.38).toFixed(2),
            "--td": (heroIndex * 18).toFixed(0),
          };
          const d = (6 + (heroIndex / total) * 22).toFixed(1);
          heroIndex++;
          return { ch, w, d };
        })
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line1, line2, lang]);

  return built.map((words, li) => (
    <span className="ln" key={li}>
      <span>
        {words.map((chars, wi) => (
          <Fragment key={wi}>
            {wi > 0 ? " " : null}
            <span className="wordw">
              {chars.map((c, ci) => (
                <span className="w" style={c.w} key={ci}>
                  <span className="wi" data-d={c.d}>{c.ch}</span>
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  ));
}
