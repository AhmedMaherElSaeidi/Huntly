import { Link } from "react-router-dom";
import Icon from "../../../../shared/components/Icon/Icon";
import { useSearchStore } from "../../searchStore";
import ResultsTabs from "../../components/ResultsTabs/ResultsTabs";
import "./ResultsPage.scss";

export default function ResultsPage() {
  const results = useSearchStore((s) => s.results);
  const country = useSearchStore((s) => s.search.home.country);
  const rawCount = useSearchStore((s) => Object.keys(s.raw).length);
  const downloadRaw = useSearchStore((s) => s.downloadRaw);
  const downloadExcel = useSearchStore((s) => s.downloadExcel);

  return (
    <div className="results-page">
      <div className="results-bar">
        <Link to="/search" className="btn pill">← Back to Search</Link>
        <button type="button" className="btn primary pill" disabled={!results} onClick={downloadExcel}>
          <Icon name="download" />
          Download Excel
        </button>
      </div>
      <ResultsTabs results={results} country={country} rawCount={rawCount} onDownloadRaw={downloadRaw} />
    </div>
  );
}
