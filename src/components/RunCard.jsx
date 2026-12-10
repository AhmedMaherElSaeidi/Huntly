import { useState } from "react";
import { WINDOW_LABELS } from "../config/settings";
import { useAppStore } from "../store/useAppStore";
import { useSearchPlan } from "../hooks/useSearchPlan";
import Icon from "./ui/Icon";

export default function RunCard({ hunter: h }) {
  const s = useAppStore();
  const plan = useSearchPlan();
  const [show, setShow] = useState(false);
  return (
    <section className="run">
      <header className="run-head">
        <span className="bolt"><Icon name="bolt" /></span>
        <div><h2>Run</h2><p>Configure your search and start</p></div>
      </header>
      <div className="run-body">
        <div className="field">
          <label htmlFor="token">Apify token</label>
          <span className="input-wrap">
            <input id="token" type={show ? "text" : "password"} value={s.token} onChange={(e) => s.setToken(e.target.value)} placeholder="apify_api_..." autoComplete="off" />
            <button type="button" className="icon-btn" aria-label={show ? "Hide token" : "Show token"} onClick={() => setShow(!show)}><Icon name={show ? "eyeOff" : "eye"} /></button>
          </span>
        </div>
        <label className="check">
          <input type="checkbox" checked={s.rememberToken} onChange={(e) => s.setRememberToken(e.target.checked)} />
          <span>Remember on this browser</span>
        </label>
        {s.rememberToken && <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>}

        <div className="field">
          <label htmlFor="window">Time window</label>
          <span className="input-wrap lead">
            <Icon name="calendar" />
            <select id="window" value={s.windowKey} onChange={(e) => s.setWindowKey(e.target.value)}>
              {Object.entries(WINDOW_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <Icon name="chevron" className="trail" />
          </span>
        </div>
        <label className="check">
          <input type="checkbox" checked={s.includeSeen} onChange={(e) => s.setIncludeSeen(e.target.checked)} />
          <span>Include postings I've already seen</span>
        </label>

        <p className="note info">
          <Icon name="database" />
          {plan.runs ? `${plan.searches} searches in ${plan.runs} runs, up to ${plan.postings.toLocaleString()} postings.` : "Nothing to search yet. Choose positions and an area."}
        </p>
        <button className="btn primary big" disabled={h.busy || !plan.runs} onClick={h.fetchAndProcess}>
          <Icon name="play" />{h.busy ? "Fetching..." : "Fetch and process"}
        </button>
      </div>
    </section>
  );
}
