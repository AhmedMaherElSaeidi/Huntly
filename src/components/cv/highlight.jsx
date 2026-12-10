import { useMemo } from "react";
import { esc } from "../../lib/scoring";

/** Returns a function that wraps every matched skill in <mark>. */
export function useHighlight(skills) {
  const re = useMemo(() => {
    const terms = Object.keys(skills).sort((a, b) => b.length - a.length).map(esc);
    return terms.length ? new RegExp(`(?<![a-z])(${terms.join("|")})(?![a-z])`, "gi") : null;
  }, [skills]);
  // One capture group puts every match at an odd index after split().
  return (text) => (re ? text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p)) : text);
}
