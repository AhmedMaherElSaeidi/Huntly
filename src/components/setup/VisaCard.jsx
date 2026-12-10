import { useAppStore } from "../../store/useAppStore";
import { REGIONS } from "../../config/regions";
import { MAX_VISA_POSITIONS } from "../../config/search";
import Card from "../ui/Card";
import Icon from "../ui/Icon";
import Toggle from "../ui/Toggle";

export default function VisaCard() {
  const { search: { visa, home }, setVisa, toggleCountry, setCountries } = useAppStore();
  const regions = REGIONS.map((r) => ({ ...r, countries: r.countries.filter((c) => c !== home.country) })).filter((r) => r.countries.length);
  return (
    <Card icon="plane" title="Visa and relocation abroad"
      subtitle={<>Finds jobs that mention visa sponsorship or relocation. <b>Uses your first {MAX_VISA_POSITIONS} positions in each country.</b></>}
      action={<label className="switch-label"><span>Search</span><Toggle checked={visa.enabled} onChange={(enabled) => setVisa({ enabled })} label="Search abroad" /></label>}>
      <fieldset className="bare" disabled={!visa.enabled}>
        {regions.map((r) => {
          const n = r.countries.filter((c) => visa.countries.includes(c)).length;
          return (
            <div key={r.id} className="region">
              <div className="region-head">
                <h4>{r.label}</h4><small>{n}/{r.countries.length}</small><span className="grow" />
                <button type="button" className="link" onClick={() => setCountries(r.countries, true)}>All</button>
                <button type="button" className="link" onClick={() => setCountries(r.countries, false)}>None</button>
              </div>
              <div className="picks">
                {r.countries.map((c) => {
                  const on = visa.countries.includes(c);
                  return <button key={c} type="button" className="pick" aria-pressed={on} onClick={() => toggleCountry(c)}>{on && <Icon name="check" />}{c}</button>;
                })}
              </div>
            </div>
          );
        })}
      </fieldset>
    </Card>
  );
}
