import { LIMITS, MAX_VISA_POSITIONS, S, VISA_SUFFIX } from "../config/search";
import { REGIONS } from "../config/regions";

/** Resolves available, custom, and active country lists for one region. */
export function getRegionCountries(region, search) {
  const custom = search?.customRegionCountries?.[region.id] || [];
  const available = [...region.countries];
  for (const c of custom) {
    if (!available.some((x) => x.toLowerCase() === c.toLowerCase())) available.push(c);
  }
  const configured = search?.regionCountries?.[region.id];
  const active =
    configured === undefined
      ? available
      : available.filter((c) => configured.includes(c));
  return { available, active, custom };
}

/** Returns the selected region objects (with active countries), target countries, and a concise display label. */
export function resolveSiteTarget(search) {
  const scope = search?.siteScope || "country";
  if (scope === "regions") {
    const selectedIds = search?.regions || [];
    const selectedRegions = REGIONS.filter((r) => selectedIds.includes(r.id)).map((r) => ({
      ...r,
      countries: getRegionCountries(r, search).active,
    }));
    const countries = selectedRegions.flatMap((r) => r.countries);
    const label =
      selectedRegions.length === 0
        ? ""
        : selectedRegions.length <= 2
          ? selectedRegions.map((r) => r.label).join(", ")
          : `${selectedRegions.slice(0, 2).map((r) => r.label).join(", ")} +${selectedRegions.length - 2}`;
    return { scope: "regions", selectedRegions, countries, label, country: label, city: "" };
  }

  const country = (search?.home?.country || "").trim();
  const city = (search?.home?.city || "").trim();
  return {
    scope: "country",
    selectedRegions: [],
    countries: country ? [country] : [],
    label: country,
    country,
    city,
  };
}

/** Turns the person's choices into Apify run groups: { name: { urls, limit, kind } }. */
export function buildSearchPlan(search, positions) {
  const groups = {};
  if (!positions.length) return groups;

  const target = resolveSiteTarget(search);
  const mode = search?.home?.mode || "all";
  const needsRelocation = Boolean(search?.visa?.enabled);

  if (needsRelocation) {
    const visaPositions = positions.slice(0, MAX_VISA_POSITIONS);
    if (target.scope === "regions") {
      for (const region of target.selectedRegions) {
        if (region.countries.length) {
          groups[`visa_${region.id}`] = {
            kind: "visa",
            limit: LIMITS.visa,
            urls: region.countries.flatMap((c) => visaPositions.map((p) => S(`${p} ${VISA_SUFFIX}`, c, "&f_E=2,3"))),
          };
        }
      }
    } else if (target.country) {
      groups.visa_country = {
        kind: "visa",
        limit: LIMITS.visa,
        urls: visaPositions.map((p) => S(`${p} ${VISA_SUFFIX}`, target.country, "&f_E=2,3")),
      };
    }
    return groups;
  }

  if (target.scope === "regions") {
    for (const region of target.selectedRegions) {
      if (!region.countries.length) continue;
      if (mode !== "remote") {
        groups[`site_${region.id}_onsite`] = {
          kind: "home",
          limit: LIMITS.home,
          urls: region.countries.flatMap((c) => positions.map((p) => S(p, c, "&f_E=1,2,3&f_WT=1,3"))),
        };
      }
      if (mode !== "onsite") {
        groups[`site_${region.id}_remote`] = {
          kind: "remote",
          limit: LIMITS.remote,
          urls: region.countries.flatMap((c) => positions.map((p) => S(p, c, "&f_WT=2"))),
        };
      }
    }
  } else if (target.country) {
    if (mode !== "remote") {
      groups.home_onsite = {
        kind: "home",
        limit: LIMITS.home,
        urls: positions.map((p) => S(p, target.city || target.country, "&f_E=1,2,3&f_WT=1,3")),
      };
    }
    if (mode !== "onsite") {
      groups.home_remote = {
        kind: "remote",
        limit: LIMITS.remote,
        urls: positions.map((p) => S(p, target.country, "&f_WT=2")),
      };
    }
  }

  return groups;
}

export function planStats(groups) {
  const list = Object.values(groups);
  return { runs: list.length, searches: list.reduce((n, g) => n + g.urls.length, 0), postings: list.reduce((n, g) => n + g.urls.length * g.limit, 0) };
}
