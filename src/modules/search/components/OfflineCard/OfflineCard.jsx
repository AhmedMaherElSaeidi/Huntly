import { useNavigate } from "react-router-dom";
import Card from "../../../../shared/components/Card/Card";
import FilePick from "../../../../shared/components/FilePick/FilePick";
import Icon from "../../../../shared/components/Icon/Icon";
import { useSearchStore } from "../../searchStore";
import "./OfflineCard.scss";

export default function OfflineCard({ onDone }) {
  const navigate = useNavigate();
  const seen = useSearchStore((s) => s.seen.length);
  const rawCount = useSearchStore((s) => Object.keys(s.raw).length);
  const busy = useSearchStore((s) => s.busy);
  const clearSeen = useSearchStore((s) => s.clearSeen);
  const loadRawFiles = useSearchStore((s) => s.loadRawFiles);
  const processStored = useSearchStore((s) => s.processStored);
  const seedFromWorkbooks = useSearchStore((s) => s.seedFromWorkbooks);

  const handleProcess = () => {
    if (processStored()) {
      onDone?.();
      navigate("/search/results");
    }
  };

  return (
    <Card icon="tools" title="Offline tools">
      <div className="tool-grid">
        <FilePick className="tool" accept=".json" onFiles={loadRawFiles}>
          <Icon name="braces" />
          <span>Load raw JSON</span>
        </FilePick>
        <button type="button" className="tool" disabled={!rawCount || busy} onClick={handleProcess}>
          <Icon name="sliders" />
          <span>Process</span>
        </button>
        <FilePick className="tool" accept=".xlsx" onFiles={seedFromWorkbooks}>
          <Icon name="book" />
          <span>Import old workbooks</span>
        </FilePick>
        <button type="button" className="tool" onClick={clearSeen}>
          <Icon name="trash" />
          <span>Clear seen</span>
        </button>
      </div>
      <p className="note info"><Icon name="info" />{seen} postings remembered. {rawCount} raw files stored.</p>
    </Card>
  );
}
