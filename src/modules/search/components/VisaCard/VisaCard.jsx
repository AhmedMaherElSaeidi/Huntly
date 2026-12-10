import Card from "../../../../shared/components/Card/Card";
import Icon from "../../../../shared/components/Icon/Icon";
import Toggle from "../../../../shared/components/Toggle/Toggle";
import { REGIONS } from "../../config/regions";
import { MAX_VISA_POSITIONS } from "../../config/search";
import { useSearchStore } from "../../searchStore";
import "./VisaCard.scss";

export default function VisaCard() {
  const visa = useSearchStore((s) => s.search.visa);
  const homeCountry = useSearchStore((s) => s.search.home.country);
  const setVisa = useSearchStore((s) => s.setVisa);
  const toggleCountry = useSearchStore((s) => s.toggleCountry);
  const setCountries = useSearchStore((s) => s.setCountries);

  const regions = REGIONS
    .map((r) => ({ ...r, countries: r.countries.filter((c) => c !== homeCountry) }))
    .filter((r) => r.countries.length);

  return (
    <Card
      icon="plane"
      title="Visa and relocation abroad"
      subtitle={<>Finds jobs that mention visa sponsorship or relocation. <b>Uses your first {MAX_VISA_POSITIONS} positions in each country.</b></>}
      action={
        <label className="switch-label">
          <span>Search</span>
          <Toggle checked={visa.enabled} onChange={(enabled) => setVisa({ enabled })} label="Search abroad" />
        </label>
      }
    >
      <fieldset className="bare" disabled={!visa.enabled}>
        {regions.map((r) => {
          const n = r.countries.filter((c) => visa.countries.includes(c)).length;
          return (
            <div key={r.id} className="region">
              <div className="region-head">
                <h4>{r.label}</h4>
                <small>{n}/{r.countries.length}</small>
                <span className="grow" />
                <button type="button" className="link" onClick={() => setCountries(r.countries, true)}>All</button>
                <button type="button" className="link" onClick={() => setCountries(r.countries, false)}>None</button>
              </div>
              <div className="picks">
                {r.countries.map((c) => {
                  const on = visa.countries.includes(c);
                  return (
                    <button key={c} type="button" className="pick" aria-pressed={on} onClick={() => toggleCountry(c)}>
                      {on && <Icon name="check" />}
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </fieldset>
    </Card>
  );
}
