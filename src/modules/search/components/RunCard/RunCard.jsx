import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import Icon from "../../../../shared/components/Icon/Icon";
import { WINDOW_LABELS } from "../../config/settings";
import { getSearchPlan } from "../../searchService";
import { useSearchStore } from "../../searchStore";
import { useCvStore } from "../../../cv/cvStore";
import "./RunCard.scss";

export default function RunCard() {
  const { openDrawer } = useOutletContext() || {};
  const token = useSearchStore((s) => s.token);
  const windowKey = useSearchStore((s) => s.windowKey);
  const includeSeen = useSearchStore((s) => s.includeSeen);
  const search = useSearchStore((s) => s.search);
  const busy = useSearchStore((s) => s.busy);
  const setWindowKey = useSearchStore((s) => s.setWindowKey);
  const setIncludeSeen = useSearchStore((s) => s.setIncludeSeen);
  const fetchAndProcess = useSearchStore((s) => s.fetchAndProcess);

  const cv = useCvStore((s) => s.cv);
  const plan = useMemo(() => getSearchPlan(search, cv), [search, cv]);

  const handleRun = async () => {
    await fetchAndProcess(cv);
  };

  const emptyHint = !plan.positions.length
    ? "Choose at least one position below."
    : search.siteScope === "regions"
      ? "Select at least one region below."
      : "Enter a country below.";

  return (
    <section className="run">
      <header className="run-head">
        <span className="bolt"><Icon name="bolt" /></span>
        <div>
          <h2>Run</h2>
          <p>Configure your search and start</p>
        </div>
      </header>
      <div className="run-body">
        <div className="field">
          <label htmlFor="window">Time window</label>
          <span className="input-wrap lead">
            <Icon name="calendar" />
            <select id="window" value={windowKey} onChange={(e) => setWindowKey(e.target.value)}>
              {Object.entries(WINDOW_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <Icon name="chevron" className="trail" />
          </span>
        </div>

        <label className="check">
          <input type="checkbox" checked={includeSeen} onChange={(e) => setIncludeSeen(e.target.checked)} />
          <span>Include postings I've already seen</span>
        </label>

        {!token.trim() && openDrawer && (
          <p className="note info">
            <Icon name="lock" />
            <span>
              No Apify token set.{" "}
              <button type="button" className="link" style={{ padding: 0 }} onClick={openDrawer}>
                Configure in side menu
              </button>
            </span>
          </p>
        )}

        <p className="note info">
          <Icon name="database" />
          {plan.runs
            ? `${plan.searches} searches in ${plan.runs} runs, up to ${plan.postings.toLocaleString()} postings.`
            : emptyHint}
        </p>

        <button type="button" className="btn primary big" disabled={busy || !plan.runs} onClick={handleRun}>
          <Icon name="play" />
          {busy ? "Fetching..." : "Fetch and process"}
        </button>
      </div>
    </section>
  );
}
