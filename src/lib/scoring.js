export const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const termPattern = (k) => new RegExp("(?<![a-z])" + esc(k) + "(?![a-z])", "i");
const count = (list, t) => list.filter((n) => t.includes(n)).length;

/** Compile the profile once, then score many postings. */
export function makeScorer({ skills, titleBoost, softNeg, hardNeg }) {
  const patterns = Object.entries(skills).map(([k, w]) => [k, w, termPattern(k)]);
  return (j, lo, up) => {
    const t = (j.title || "").toLowerCase(), d = (j.descriptionText || "").toLowerCase(), s = j.seniorityLevel || "";
    let sc = 0;
    const hits = new Set();
    for (const [k, w, pat] of patterns) {
      if (pat.test(d)) { sc += w; hits.add(k); }
      if (pat.test(t)) sc += w;
    }
    for (const [k, w] of Object.entries(titleBoost)) if (t.includes(k)) sc += w;
    sc += s === "Entry level" || s === "Associate" ? 4 : s === "Not Applicable" ? 1 : s === "Mid-Senior level" ? -2 : 0;
    sc -= 6 * count(softNeg, t) + 10 * count(hardNeg, t);
    if (lo !== null && lo >= 2 && up !== null && up >= 5) sc -= 6;
    return [sc, [...hits].sort()];
  };
}
