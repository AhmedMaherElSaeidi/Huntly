import { useSearchStore } from "../../searchStore";
import RunCard from "../../components/RunCard/RunCard";
import PositionsCard from "../../components/PositionsCard/PositionsCard";
import SitesCard from "../../components/SitesCard/SitesCard";
import FineTuneCard from "../../components/FineTuneCard/FineTuneCard";
import LogPanel from "../../components/LogPanel/LogPanel";
import ResultsTabs from "../../components/ResultsTabs/ResultsTabs";
import "./SearchPage.scss";

export default function SearchPage() {
  const log = useSearchStore((s) => s.log);
  const runSteps = useSearchStore((s) => s.runSteps);
  const results = useSearchStore((s) => s.results);
  const rawCount = useSearchStore((s) => Object.keys(s.raw).length);
  const downloadRaw = useSearchStore((s) => s.downloadRaw);
  const downloadExcel = useSearchStore((s) => s.downloadExcel);

  return (
    <div className="hunt">
      <div className="col hunt-filters">
        <RunCard />
        <LogPanel lines={log} steps={runSteps} />
        <PositionsCard />
        <SitesCard />
        <FineTuneCard />
      </div>
      <div className="col hunt-results">
        <ResultsTabs
          results={results}
          rawCount={rawCount}
          onDownloadRaw={downloadRaw}
          onDownloadExcel={downloadExcel}
        />
      </div>
    </div>
  );
}
