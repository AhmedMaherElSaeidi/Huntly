import { useMemo } from "react";
import Icon from "../../../../shared/components/Icon/Icon";
import { GREEN, SHEETS } from "../../utils/excel";
import JobCard from "../JobCard/JobCard";
import "./ResultsTabs.scss";

const EMPTY = { home: [], remote: [], visa: [], excluded: {} };
const KIND_LABELS = { home: "Onsite", remote: "Remote", visa: "Visa & Relocation" };

export default function ResultsTabs({ results, rawCount, onDownloadRaw, onDownloadExcel }) {
  const data = results || EMPTY;

  const allRows = useMemo(() => {
    const combined = [];
    const seenLinks = new Set();
    for (const sheet of SHEETS) {
      for (const j of data[sheet.key] || []) {
        const key = `${sheet.key}:${j.link}`;
        if (seenLinks.has(key)) continue;
        seenLinks.add(key);
        const f = sheet.fill(j);
        combined.push({
          key,
          job: { ...j, kindLabel: KIND_LABELS[sheet.key] },
          tone: f === GREEN ? "good" : f ? "maybe" : "",
        });
      }
    }
    return combined.sort((a, b) => (b.job.score ?? 0) - (a.job.score ?? 0));
  }, [data]);

  const totalResults = allRows.length;

  return (
    <section className="panel results">
      <header className="results-head">
        <div>
          <h3>Search results</h3>
          <p className="note">
            {results
              ? `${totalResults} ranked posting${totalResults === 1 ? "" : "s"} found`
              : "Configure your filters on the left and click Fetch and process"}
          </p>
        </div>
        <div className="results-actions">
          {rawCount > 0 && (
            <button type="button" className="btn pill" onClick={onDownloadRaw}>
              <Icon name="download" />
              Raw JSON ({rawCount})
            </button>
          )}
          <button type="button" className="btn primary pill" disabled={!results || totalResults === 0} onClick={onDownloadExcel}>
            <Icon name="download" />
            Download Excel
          </button>
        </div>
      </header>

      {Object.keys(data.excluded || {}).length > 0 && (
        <p className="note">
          Excluded from visa list: {Object.entries(data.excluded).map(([k, v]) => `${k} (${v})`).join(", ")}
        </p>
      )}

      {allRows.length > 0 ? (
        <ol className="jobs">
          {allRows.map(({ key, job, tone }) => (
            <JobCard key={key} job={job} tone={tone} />
          ))}
        </ol>
      ) : (
        <div className="results-empty">
          <Icon name="search" />
          <p className="note big">
            {results
              ? "No postings matched your current criteria."
              : "Your ranked job matches will appear here once you run a search."}
          </p>
        </div>
      )}
    </section>
  );
}
