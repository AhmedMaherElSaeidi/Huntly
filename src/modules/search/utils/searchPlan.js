import { LIMITS, MAX_VISA_POSITIONS, S, VISA_SUFFIX } from "../config/search";
import { REGIONS } from "../config/regions";

/** Turns the person's choices into Apify run groups: { name: { urls, limit, kind } }. */
export function buildSearchPlan(search, positions) {
  const groups = {};
  if (!positions.length) return groups;
  const { home, visa } = search;
  const country = (home.country || "").trim();
  if (home.enabled && country) {
    if (home.mode !== "remote")
      groups.home_onsite = { kind: "home", limit: LIMITS.home, urls: positions.map((p) => S(p, home.city || country, "&f_E=1,2,3&f_WT=1,3")) };
    if (home.mode !== "onsite")
      groups.home_remote = { kind: "remote", limit: LIMITS.remote, urls: positions.map((p) => S(p, country, "&f_WT=2")) };
  }
  if (visa.enabled) {
    const visaPositions = positions.slice(0, MAX_VISA_POSITIONS);
    for (const region of REGIONS) {
      const countries = region.countries.filter((c) => visa.countries.includes(c) && c !== country);
      if (countries.length)
        groups[`visa_${region.id}`] = { kind: "visa", limit: LIMITS.visa,
          urls: countries.flatMap((c) => visaPositions.map((p) => S(`${p} ${VISA_SUFFIX}`, c, "&f_E=2,3"))) };
    }
  }
  return groups;
}

export function planStats(groups) {
  const list = Object.values(groups);
  return { runs: list.length, searches: list.reduce((n, g) => n + g.urls.length, 0), postings: list.reduce((n, g) => n + g.urls.length * g.limit, 0) };
}
