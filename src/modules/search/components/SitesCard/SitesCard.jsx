import { useState } from "react";
import Card from "../../../../shared/components/Card/Card";
import Icon from "../../../../shared/components/Icon/Icon";
import { COUNTRY_LIST } from "../../config/countries";
import { REGIONS } from "../../config/regions";
import { DEFAULT_CITY, MAX_VISA_POSITIONS } from "../../config/search";
import { useSearchStore } from "../../searchStore";
import { getRegionCountries } from "../../utils/searchPlan";
import "./SitesCard.scss";

const SCOPES = [
  ["regions", "By region"],
  ["country", "Single country"],
];

const MODES = [
  ["onsite", "Onsite"],
  ["remote", "Remote"],
  ["all", "All"],
];

export default function SitesCard() {
  const search = useSearchStore((s) => s.search);
  const setSiteScope = useSearchStore((s) => s.setSiteScope);
  const toggleRegion = useSearchStore((s) => s.toggleRegion);
  const setRegions = useSearchStore((s) => s.setRegions);
  const toggleRegionCountry = useSearchStore((s) => s.toggleRegionCountry);
  const setRegionAllCountries = useSearchStore((s) => s.setRegionAllCountries);
  const addRegionCountry = useSearchStore((s) => s.addRegionCountry);
  const removeCustomRegionCountry = useSearchStore((s) => s.removeCustomRegionCountry);
  const setHome = useSearchStore((s) => s.setHome);
  const setVisa = useSearchStore((s) => s.setVisa);

  const [countryInputs, setCountryInputs] = useState({});

  const siteScope = search.siteScope || "country";
  const selectedRegionIds = search.regions || [];
  const home = search.home || {};
  const needsRelocation = Boolean(search.visa?.enabled);

  const pickCountry = (country) => setHome({ country, city: DEFAULT_CITY[country] ?? country });

  const regionDetails = REGIONS.map((r) => ({
    ...r,
    ...getRegionCountries(r, search),
  }));
  const activeRegions = regionDetails.filter((r) => selectedRegionIds.includes(r.id));
  const regionCountryCount = activeRegions.reduce((sum, r) => sum + r.active.length, 0);

  const handleAddCountry = (regionId) => {
    const val = (countryInputs[regionId] || "").trim();
    if (!val) return;
    addRegionCountry(regionId, val);
    setCountryInputs((prev) => ({ ...prev, [regionId]: "" }));
  };

  const scopeSeg = (
    <div className="seg fill" role="radiogroup" aria-label="Search area scope">
      {SCOPES.map(([v, l]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={siteScope === v}
          className={siteScope === v ? "on" : ""}
          onClick={() => setSiteScope(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );

  return (
    <Card
      icon="globe"
      title="Sites & location"
      subtitle="Search by region or narrow down to one country"
    >
      <datalist id="country-list">
        {COUNTRY_LIST.map((c) => <option key={c} value={c} />)}
      </datalist>

      {scopeSeg}

      {siteScope === "regions" ? (
        <div className="site-regions">
          <div className="site-regions-head">
            <span className="note">
              {selectedRegionIds.length
                ? `Searching ${regionCountryCount} countries across ${selectedRegionIds.length} region${selectedRegionIds.length > 1 ? "s" : ""}.`
                : "Select at least one region."}
            </span>
            <span className="grow" />
            <button type="button" className="link" onClick={() => setRegions(REGIONS.map((r) => r.id))}>All</button>
            <button type="button" className="link" onClick={() => setRegions([])}>Clear</button>
          </div>
          <div className="picks">
            {regionDetails.map((r) => {
              const on = selectedRegionIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  className="pick lg"
                  aria-pressed={on}
                  onClick={() => toggleRegion(r.id)}
                >
                  {on && <Icon name="check" />}
                  <span>{r.label}</span>
                  <small className="region-count">
                    ({r.active.length === r.available.length ? r.available.length : `${r.active.length}/${r.available.length}`})
                  </small>
                </button>
              );
            })}
          </div>

          {activeRegions.length > 0 && (
            <div className="region-list">
              {activeRegions.map((r) => (
                <div key={r.id} className="region-box">
                  <div className="region-box-head">
                    <h4>{r.label}</h4>
                    <small>{r.active.length}/{r.available.length}</small>
                    <span className="grow" />
                    <button type="button" className="link" onClick={() => setRegionAllCountries(r.id, true)}>All</button>
                    <button type="button" className="link" onClick={() => setRegionAllCountries(r.id, false)}>None</button>
                  </div>
                  <div className="picks">
                    {r.available.map((c) => {
                      const on = r.active.includes(c);
                      const isCustom = r.custom.includes(c) && !REGIONS.find((x) => x.id === r.id)?.countries.includes(c);
                      if (isCustom) {
                        return (
                          <span key={c} className="pick-custom">
                            <button type="button" className="pick" aria-pressed={on} onClick={() => toggleRegionCountry(r.id, c)}>
                              {on && <Icon name="check" />}
                              {c}
                            </button>
                            <button
                              type="button"
                              className="pick-del"
                              aria-label={`Remove ${c} from ${r.label}`}
                              onClick={() => removeCustomRegionCountry(r.id, c)}
                            >
                              ×
                            </button>
                          </span>
                        );
                      }
                      return (
                        <button key={c} type="button" className="pick" aria-pressed={on} onClick={() => toggleRegionCountry(r.id, c)}>
                          {on && <Icon name="check" />}
                          {c}
                        </button>
                      );
                    })}
                  </div>
                  <div className="add-row">
                    <span className="input-wrap lead">
                      <Icon name="plusCircle" />
                      <input
                        list="country-list"
                        value={countryInputs[r.id] || ""}
                        onChange={(e) => setCountryInputs((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && handleAddCountry(r.id)}
                        placeholder={`Add country to ${r.label}`}
                      />
                    </span>
                    <button type="button" className="btn soft" onClick={() => handleAddCountry(r.id)}>Add</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="site-country">
          <div className="field">
            <label htmlFor="single-country">Country</label>
            <span className="input-wrap lead">
              <Icon name="globe" />
              <input
                id="single-country"
                list="country-list"
                value={home.country || ""}
                onChange={(e) => pickCountry(e.target.value)}
                placeholder="Type or select a country"
              />
            </span>
          </div>
          {!needsRelocation && home.mode !== "remote" && (
            <div className="field">
              <label htmlFor="city"><Icon name="pin" className="inline-icon" />Area for onsite jobs</label>
              <input
                id="city"
                value={home.city || ""}
                onChange={(e) => setHome({ city: e.target.value })}
                placeholder={home.country || "City or region"}
              />
            </div>
          )}
        </div>
      )}

      {!needsRelocation && (
        <div className="field">
          <span>Work mode</span>
          <div className="seg fill" role="radiogroup" aria-label="Work mode">
            {MODES.map(([v, l]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={home.mode === v}
                className={home.mode === v ? "on" : ""}
                onClick={() => setHome({ mode: v })}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="reloc-wrap">
        <button
          type="button"
          className={`reloc-btn ${needsRelocation ? "on" : ""}`}
          aria-pressed={needsRelocation}
          onClick={() => setVisa({ enabled: !needsRelocation })}
        >
          <span className="reloc-icon">
            <Icon name="plane" />
          </span>
          <span className="reloc-copy">
            <strong>Visa &amp; relocation support</strong>
            <small>
              {needsRelocation
                ? `Filtering for relocation / sponsorship across selected sites (first ${MAX_VISA_POSITIONS} positions).`
                : "Off — fetching all matching jobs in the selected sites."}
            </small>
          </span>
          <span className="reloc-badge">{needsRelocation ? "On" : "Off"}</span>
        </button>
      </div>
    </Card>
  );
}
