import { SENIOR } from "../config/settings";

export function yearsInfo(desc) {
  const lows = [], ups = [];
  const re = /(\d+)\s*\+?\s*(?:to|-|\u2013)?\s*(\d+)?\s*\+?\s*years?/g;
  for (const m of (desc || "").toLowerCase().matchAll(re)) {
    const a = +m[1];
    if (a >= 15) continue;
    const b = m[2] ? +m[2] : a;
    lows.push(a); ups.push(b < 15 ? b : a);
  }
  return lows.length ? [Math.max(...lows), Math.max(...ups)] : [null, null];
}

export function expFit(j, lo, up, maxYears) {
  const t = (j.title || "").toLowerCase(), s = j.seniorityLevel || "";
  if (lo !== null && lo > maxYears) return false;
  if (SENIOR.test(t) && ((up !== null && up >= 5) || lo === null || lo > maxYears)) return false;
  if ((s === "Mid-Senior level" || s === "Director") && (lo === null || lo > maxYears)) return false;
  return true;
}

export function formatYears(j) {
  if (j.lo == null) return "Not stated";
  return j.up == null || j.up === j.lo ? String(j.lo) : `${j.lo}-${j.up}`;
}
