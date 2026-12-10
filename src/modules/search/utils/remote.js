import { esc } from "./scoring";

export function isRemote(j) {
  const loc = (j.location || "").toLowerCase(), d = (j.descriptionText || "").toLowerCase(), t = (j.title || "").toLowerCase();
  return loc.includes("remote") || /\bremote\b/.test(t) || /(this is a|fully|100%|completely)\s+remote/.test(d) ||
    /(work mode|location)\s*[:-]\s*(fully\s+)?remote/.test(d) || d.includes("remote-first") ||
    /remote (role|position|job|opportunity|contract)/.test(d);
}

export function remoteMode(j) {
  const d = j.descriptionText || "", t = j.title || "";
  if (/\b(not|non|no)[- ]remote\b|work from office|no wfh|on-?site only/i.test(d)) return null;
  if (/(work mode|location|work type)\s*[:-]\s*(fully\s+)?remote|(fully|100%|completely)\s+remote|remote (?:role|position|job|work)|work(?:ing)? remotely|remote-first/i.test(d + " " + t) ||
      /\bremote\b/i.test(t)) return "Remote";
  return null;
}

export function remoteAccess(j, home) {
  const d = j.descriptionText || "", loc = j.location || "";
  const extra = Array.isArray(home?.countries) ? home.countries : [];
  const terms = [home?.country, (home?.city || "").split(",")[0].trim(), ...extra].filter(Boolean);
  if (terms.length) {
    const mention = new RegExp("\\b(" + [...new Set(terms)].map(esc).join("|") + ")\\b", "i");
    const m = mention.exec(d) || mention.exec(loc);
    if (m) return `${extra.length ? m[1] : home.country} mentioned`;
  }
  if (/anywhere in the world|work from anywhere|global(?:ly)? remote|any country|all countries|around the world/i.test(d)) return "Possibly open worldwide - confirm";
  if (/right to work|work authori[sz]ation|eligible to work|must (?:be )?(?:based|located|resid)|\bLPA\b|\bINR\b/i.test(d)) return "Probably tied to one country";
  return "Not stated - probably tied to " + (loc.split(",").pop().trim() || "one country");
}
