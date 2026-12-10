import { NEG, STRONG, WEAK, NATIONALS, LANG, COUNTRIES, SKIP_COMPANIES } from "../config/visaSignals";

export function snippet(raw, pats) {
  const d = raw.replace(/\n/g, " ");
  for (const p of pats) {
    const m = new RegExp(p.source, "i").exec(d);
    if (m) return d.slice(Math.max(0, m.index - 60), m.index + m[0].length + 70).replace(/\s+/g, " ").trim();
  }
  return "";
}

export function localLanguage(d) {
  const m = LANG.exec(d || "");
  return m ? m[0].replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

export function country(loc) {
  for (const [k, v] of COUNTRIES) if ((loc || "").includes(k)) return v;
  return (loc || "").split(",").pop().trim();
}

/** Returns { reason } when excluded, or { tier, evidence } when the posting mentions sponsorship/relocation. */
export function visaSignal(j) {
  const raw = j.descriptionText || "", d = raw.toLowerCase();
  if (SKIP_COMPANIES.includes((j.companyName || "").trim().toLowerCase())) return { reason: null };
  if (NATIONALS.test(raw)) return { reason: "nationals only" };
  if (NEG.some((p) => p.test(d))) return { reason: "says no sponsorship" };
  const strong = STRONG.filter((p) => p.test(d)), weak = WEAK.filter((p) => p.test(d));
  if (strong.length) return { tier: "Explicit sponsorship / visa support", evidence: snippet(raw, strong) };
  if (weak.length) return { tier: "Relocation support (visa not stated)", evidence: snippet(raw, weak) };
  return { reason: "no sponsorship wording" };
}
