import { useAppStore } from "../store/useAppStore";
import { FilePick } from "./FileButtons";
import Card from "./ui/Card";
import Icon from "./ui/Icon";

export default function OfflineCard({ hunter: h }) {
  const seen = useAppStore((s) => s.seen.length), rawCount = useAppStore((s) => Object.keys(s.raw).length), clearSeen = useAppStore((s) => s.clearSeen);
  return (
    <Card icon="tools" title="Offline tools">
      <div className="tool-grid">
        <FilePick className="tool" accept=".json" onFiles={h.loadRawFiles}><Icon name="braces" /><span>Load raw JSON</span></FilePick>
        <button className="tool" disabled={!rawCount || h.busy} onClick={h.processStored}><Icon name="sliders" /><span>Process</span></button>
        <FilePick className="tool" accept=".xlsx" onFiles={h.seedFromWorkbooks}><Icon name="book" /><span>Import old workbooks</span></FilePick>
        <button className="tool" onClick={clearSeen}><Icon name="trash" /><span>Clear seen</span></button>
      </div>
      <p className="note info"><Icon name="info" />{seen} postings remembered. {rawCount} raw files stored.</p>
    </Card>
  );
}
