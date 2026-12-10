import { Link } from "react-router-dom";
import Icon from "../../../../shared/components/Icon/Icon";
import { useSearchStore } from "../../searchStore";
import RunCard from "../../components/RunCard/RunCard";
import OfflineCard from "../../components/OfflineCard/OfflineCard";
import FineTuneCard from "../../components/FineTuneCard/FineTuneCard";
import PositionsCard from "../../components/PositionsCard/PositionsCard";
import HomeCard from "../../components/HomeCard/HomeCard";
import VisaCard from "../../components/VisaCard/VisaCard";
import LogPanel from "../../components/LogPanel/LogPanel";
import "./SearchPage.scss";

export default function SearchPage() {
  const log = useSearchStore((s) => s.log);
  const results = useSearchStore((s) => s.results);
  const totalResults = results ? results.home.length + results.remote.length + results.visa.length : 0;

  return (
    <div className="hunt">
      <div className="col">
        <RunCard />
        <OfflineCard />
        <FineTuneCard />
      </div>
      <div className="col">
        <PositionsCard />
        <LogPanel lines={log} />
        {results && (
          <div className="panel search-ready-bar">
            <span className="note big">
              <b>{totalResults}</b> ranked postings ready ({results.home.length} onsite, {results.remote.length} remote, {results.visa.length} visa).
            </span>
            <Link to="/search/results" className="btn primary pill">
              <Icon name="list" />
              View results
            </Link>
          </div>
        )}
      </div>
      <div className="col">
        <HomeCard />
        <VisaCard />
      </div>
    </div>
  );
}
