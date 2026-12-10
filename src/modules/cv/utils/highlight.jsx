import { useMemo } from "react";
import { esc } from "../../../shared/utils/termMatch";
import { cleanUrlToken, findUrlMatches, formatUrlDisplay, normalizeUrl } from "./cvSections";

/** Returns a function that wraps URLs in clickable links and matched skills in <mark>. */
export function useHighlight(skills) {
  const re = useMemo(() => {
    const terms = Object.keys(skills).sort((a, b) => b.length - a.length).map(esc);
    return terms.length ? new RegExp(`(?<![a-z])(${terms.join("|")})(?![a-z])`, "gi") : null;
  }, [skills]);

  const highlightText = (text, keyPrefix) => (
    re ? text.split(re).map((p, i) => (i % 2 ? <mark key={`${keyPrefix}-${i}`}>{p}</mark> : p)) : text
  );

  return (text) => {
    if (!text) return text;
    const matches = findUrlMatches(text);
    if (!matches.length) return highlightText(text, "t");

    const parts = [];
    let cursor = 0;
    matches.forEach((m, idx) => {
      const raw = m[0];
      const url = cleanUrlToken(raw);
      const start = m.index;
      if (start > cursor) parts.push(highlightText(text.slice(cursor, start), `s${idx}`));
      if (url) {
        const trailing = raw.slice(url.length);
        parts.push(
          <a key={`u${idx}`} className="cv-inline-link" href={normalizeUrl(url)} target="_blank" rel="noreferrer">
            {formatUrlDisplay(url)}
          </a>
        );
        if (trailing) parts.push(trailing);
      } else {
        parts.push(raw);
      }
      cursor = start + raw.length;
    });
    if (cursor < text.length) parts.push(highlightText(text.slice(cursor), "end"));
    return parts;
  };
}
