import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../../../shared/components/Icon/Icon";
import { WINDOW_LABELS } from "../../config/settings";
import { getSearchPlan } from "../../searchService";
import { useSearchStore } from "../../searchStore";
import { useCvStore } from "../../../cv/cvStore";
import "./RunCard.scss";

export default function RunCard() {
  const navigate = useNavigate();
  const token = useSearchStore((s) => s.token);
  const rememberToken = useSearchStore((s) => s.rememberToken);
  const windowKey = useSearchStore((s) => s.windowKey);
  const includeSeen = useSearchStore((s) => s.includeSeen);
  const search = useSearchStore((s) => s.search);
  const busy = useSearchStore((s) => s.busy);
  const setToken = useSearchStore((s) => s.setToken);
  const setRememberToken = useSearchStore((s) => s.setRememberToken);
  const setWindowKey = useSearchStore((s) => s.setWindowKey);
  const setIncludeSeen = useSearchStore((s) => s.setIncludeSeen);
  const fetchAndProcess = useSearchStore((s) => s.fetchAndProcess);

  const cvText = useCvStore((s) => s.cv?.text);
  const [show, setShow] = useState(false);

  const plan = useMemo(() => getSearchPlan(search, cvText), [search, cvText]);

  const handleRun = async () => {
    const ok = await fetchAndProcess(cvText);
    if (ok) navigate("/search/results");
  };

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
          <label htmlFor="token">Apify token</label>
          <span className="input-wrap">
            <input
              id="token"
              type={show ? "text" : "password"}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="apify_api_..."
              autoComplete="off"
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={show ? "Hide token" : "Show token"}
              onClick={() => setShow(!show)}
            >
              <Icon name={show ? "eyeOff" : "eye"} />
            </button>
          </span>
        </div>

        <label className="check">
          <input type="checkbox" checked={rememberToken} onChange={(e) => setRememberToken(e.target.checked)} />
          <span>Remember on this browser</span>
        </label>
        {rememberToken && (
          <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>
        )}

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

        <p className="note info">
          <Icon name="database" />
          {plan.runs
            ? `${plan.searches} searches in ${plan.runs} runs, up to ${plan.postings.toLocaleString()} postings.`
            : "Nothing to search yet. Choose positions and an area."}
        </p>

        <button type="button" className="btn primary big" disabled={busy || !plan.runs} onClick={handleRun}>
          <Icon name="play" />
          {busy ? "Fetching..." : "Fetch and process"}
        </button>
      </div>
    </section>
  );
}
