import { kindOf } from "../config/search";
import { SENIOR } from "../config/settings";
import { OFF_TOPIC } from "../config/profile";
import { jobId } from "./jobId";
import { yearsInfo, expFit } from "./experience";
import { makeScorer } from "./scoring";
import { isRemote, remoteAccess } from "./remote";
import { visaSignal, localLanguage, country } from "./visa";

function dedupe(rows) {
  const seen = new Set(), out = [];
  for (const r of rows) {
    const k = r.title.trim().toLowerCase() + "|" + r.companyName.trim().toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(r); }
  }
  return out;
}
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
const byFitThenScore = (a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score;

/** rawByGroup: { groupName: Job[] }, seen: Set<string>, profile (see config/profile), home { country, city } -> ranked results for every list. */
export function processJobs(rawByGroup, seen, includeSeen, profile, home) {
  const score = makeScorer(profile);
  const fit = (j, lo, up) => expFit(j, lo, up, profile.maxYears);
  const kinds = {};
  for (const [name, items] of Object.entries(rawByGroup))
    (kinds[kindOf(name)] ||= []).push(...items.filter((j) => includeSeen || !seen.has(jobId(j.link))));
  const kind = (k) => kinds[k] || [];
  const res = { country: home?.label || home?.country || "Selected Sites", home: [], remote: [], visa: [], excluded: {} };

  const pool = new Map(kind("home").map((j) => [jobId(j.link), j]));
  const remotePool = new Map(kind("remote").map((j) => [jobId(j.link), j]));
  for (const [k, j] of pool) if (isRemote(j)) remotePool.set(k, j);

  for (const j of pool.values()) {
    if (isRemote(j) || j.employmentType === "Volunteer") continue;
    const [lo, up] = yearsInfo(j.descriptionText);
    if (!fit(j, lo, up) || OFF_TOPIC.test(j.title)) continue;
    const [sc, hits] = score(j, lo, up);
    if (sc >= 0) res.home.push({ ...j, score: sc, skills: hits, lo, up });
  }
  for (const j of remotePool.values()) {
    const [lo, up] = yearsInfo(j.descriptionText), [sc, hits] = score(j, lo, up);
    if (sc >= 0 && !OFF_TOPIC.test(j.title))
      res.remote.push({ ...j, score: sc, skills: hits, lo, up, fits: fit(j, lo, up), access: remoteAccess(j, home) });
  }
  const visaPool = new Map(kind("visa").map((j) => [jobId(j.link), j]));
  for (const j of visaPool.values()) {
    const sig = visaSignal(j);
    if (sig.tier === undefined) { if (sig.reason) bump(res.excluded, sig.reason); continue; }
    if (SENIOR.test((j.title || "").toLowerCase())) { bump(res.excluded, "senior title"); continue; }
    const [lo, up] = yearsInfo(j.descriptionText);
    if (!fit(j, lo, up)) { bump(res.excluded, `needs ${profile.maxYears + 1}+ yrs`); continue; }
    let [sc, hits] = score(j, lo, up);
    if (localLanguage(j.descriptionText)) sc -= 8;
    if (sc < 3) { bump(res.excluded, "no stack overlap"); continue; }
    res.visa.push({ ...j, score: sc, skills: hits, lo, up, tier: sig.tier, evidence: sig.evidence, country: country(j.location) });
  }
  res.home = dedupe(res.home.sort((a, b) => b.score - a.score));
  res.remote = dedupe(res.remote.sort(byFitThenScore));
  res.visa = dedupe(res.visa.sort((a, b) =>
    Number(a.tier.startsWith("Relocation")) - Number(b.tier.startsWith("Relocation")) || b.score - a.score));
  res.newIds = Object.values(kinds).flat().map((j) => jobId(j.link));
  return res;
}
