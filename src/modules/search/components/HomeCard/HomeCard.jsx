import Card from "../../../../shared/components/Card/Card";
import Icon from "../../../../shared/components/Icon/Icon";
import Toggle from "../../../../shared/components/Toggle/Toggle";
import { COUNTRY_LIST } from "../../config/countries";
import { DEFAULT_CITY } from "../../config/search";
import { useSearchStore } from "../../searchStore";
import "./HomeCard.scss";

const MODES = [
  ["onsite", "Onsite"],
  ["remote", "Remote"],
  ["all", "All"],
];

export default function HomeCard() {
  const home = useSearchStore((s) => s.search.home);
  const setHome = useSearchStore((s) => s.setHome);

  const pick = (country) => setHome({ country, city: DEFAULT_CITY[country] ?? country });
  const country = home.country || "your country";

  const title = (
    <>
      <input
        className="title-input"
        list="country-list"
        value={home.country}
        size={Math.max(home.country.length, 8)}
        onChange={(e) => pick(e.target.value)}
        placeholder="Type a country"
        aria-label="Country"
      />
      <datalist id="country-list">
        {COUNTRY_LIST.map((c) => <option key={c} value={c} />)}
      </datalist>
    </>
  );

  return (
    <Card
      icon="globe"
      title={title}
      subtitle={`Your main focus. Remote searches cover all of ${country}, onsite searches use the area below.`}
      action={
        <label className="switch-label">
          <span>Search</span>
          <Toggle checked={home.enabled} onChange={(enabled) => setHome({ enabled })} label="Search your country" />
        </label>
      }
    >
      <fieldset className="bare" disabled={!home.enabled}>
        <div className="seg fill" role="radiogroup" aria-label="Work mode">
          {MODES.map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={home.mode === v} className={home.mode === v ? "on" : ""} onClick={() => setHome({ mode: v })}>
              {l}
            </button>
          ))}
        </div>
        {home.mode !== "remote" && (
          <div className="field">
            <label htmlFor="city"><Icon name="pin" className="inline-icon" />Area for onsite jobs</label>
            <input id="city" value={home.city} onChange={(e) => setHome({ city: e.target.value })} placeholder={home.country} />
          </div>
        )}
      </fieldset>
    </Card>
  );
}
