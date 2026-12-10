import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../../../shared/components/Icon/Icon";
import { GREEN, SHEETS } from "../../utils/excel";
import JobCard from "../JobCard/JobCard";
import "./ResultsTabs.scss";

const EMPTY = { home: [], remote: [], visa: [], excluded: {} };

export default function ResultsTabs({ results, country, rawCount, onDownloadRaw }) {
  const data = results || EMPTY;
  const c = results?.country ?? country;
  const tabs = SHEETS;
  const [active, setActive] = useState(tabs[0].key);
  const cur = tabs.find((t) => t.key === active) || tabs[0];
  const rows = data[cur.key];
  const label = (t) => (t.key === "remote" ? `Remote - ${c} OK` : t.title(c));

  return (
    <section className="results">
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={t.key === cur.key}
            className={t.key === cur.key ? "tab on" : "tab"}
            onClick={() => setActive(t.key)}
          >
            {t.key === cur.key && <Icon name="check" />}
            {label(t)}
            <b>{data[t.key].length}</b>
          </button>
        ))}
      </div>

      {cur.key === "visa" && Object.keys(data.excluded).length > 0 && (
        <p className="note">
          Excluded from visa list: {Object.entries(data.excluded).map(([k, v]) => `${k} (${v})`).join(", ")}
        </p>
      )}

      {rows.length > 0 && (
        <ol className="jobs">
          {rows.map((j) => {
            const f = cur.fill(j);
            return <JobCard key={j.link} job={j} tone={f === GREEN ? "good" : f ? "maybe" : ""} />;
          })}
        </ol>
      )}

      <div className="results-foot">
        {rows.length === 0 && (
          <p className="note info">
            <Icon name="info" />
            {results ? "No postings in this list." : (
              <>
                No results yet. <Link to="/search">Run a search</Link> to see postings here.
              </>
            )}
          </p>
        )}
        {rawCount > 0 && (
          <button type="button" className="btn pill" onClick={onDownloadRaw}>
            <Icon name="download" />
            Download raw JSON ({rawCount})
          </button>
        )}
      </div>
    </section>
  );
}
