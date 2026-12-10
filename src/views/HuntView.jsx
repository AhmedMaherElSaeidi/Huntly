import { useJobHunter } from "../hooks/useJobHunter";
import { useAppStore } from "../store/useAppStore";
import RunCard from "../components/RunCard";
import OfflineCard from "../components/OfflineCard";
import FineTuneCard from "../components/FineTuneCard";
import LogPanel from "../components/LogPanel";
import ResultsTabs from "../components/ResultsTabs";
import PositionsCard from "../components/setup/PositionsCard";
import HomeCard from "../components/setup/HomeCard";
import VisaCard from "../components/setup/VisaCard";
import Icon from "../components/ui/Icon";

export default function HuntView() {
  const hunter = useJobHunter();
  const results = useAppStore((s) => s.results), country = useAppStore((s) => s.search.home.country);
  const rawCount = useAppStore((s) => Object.keys(s.raw).length);
  return (
    <div className="hunt">
      <div className="col"><RunCard hunter={hunter} /><OfflineCard hunter={hunter} /><FineTuneCard /></div>
      <div className="col">
        <PositionsCard />
        <LogPanel lines={hunter.log} />
        <ResultsTabs results={results} country={country} rawCount={rawCount} onDownloadRaw={hunter.downloadRaw} />
      </div>
      <div className="col">
        <HomeCard />
        <VisaCard />
        <div className="end">
          <button className="btn primary pill" disabled={!results} onClick={hunter.downloadExcel}><Icon name="download" />Download Excel</button>
        </div>
      </div>
    </div>
  );
}
