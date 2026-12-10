import { useMemo, useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { PRESET_POSITIONS } from "../../config/positions";
import { cvPositions } from "../../lib/positions";
import { useSearchPlan } from "../../hooks/useSearchPlan";
import { useCvUpload } from "../../hooks/useCvUpload";
import { FilePick } from "../FileButtons";
import Card from "../ui/Card";
import Icon from "../ui/Icon";

const SOURCES = [["selected", "Pick from list", "list"], ["cv", "From my CV", "file"], ["both", "Both", null]];
const Pick = ({ on, onClick, children }) => (
  <button type="button" className="pick lg" aria-pressed={on} onClick={onClick}>{on && <Icon name="check" />}{children}</button>
);

export default function PositionsCard() {
  const { search, cv, setPositionSource, togglePosition, addPosition, toggleCvOff } = useAppStore();
  const { positions } = useSearchPlan();
  const [custom, setCustom] = useState("");
  const { upload, busy, error } = useCvUpload();
  const fromCv = useMemo(() => (cv ? cvPositions(cv.text) : []), [cv]);
  const showList = search.positionSource !== "cv", showCv = search.positionSource !== "selected";
  const listItems = [...PRESET_POSITIONS, ...search.positions.filter((p) => !PRESET_POSITIONS.includes(p))];
  const add = () => { if (custom.trim()) { addPosition(custom.trim()); setCustom(""); } };

  const seg = (
    <div className="seg fill" role="radiogroup" aria-label="Where positions come from">
      {SOURCES.map(([v, l, icon]) => (
        <button key={v} role="radio" aria-checked={search.positionSource === v} className={search.positionSource === v ? "on" : ""} onClick={() => setPositionSource(v)}>
          {icon && <Icon name={icon} />}{l}
        </button>
      ))}
    </div>
  );

  return (
    <Card icon="briefcase" title="Positions" subtitle="Choose how to pick positions" action={seg} className="wrap-head">
      {showList && (
        <>
          <div className="picks">{listItems.map((p) => <Pick key={p} on={search.positions.includes(p)} onClick={() => togglePosition(p)}>{p}</Pick>)}</div>
          <div className="add-row">
            <span className="input-wrap lead">
              <Icon name="plusCircle" />
              <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add your own title" />
            </span>
            <button className="btn soft" onClick={add}>Add</button>
          </div>
        </>
      )}
      {showCv && (
        <>
          {showList && <h4>Found in your CV</h4>}
          {!cv && (
            <div className="row center">
              <FilePick label={busy ? "Reading..." : "Upload your CV"} accept=".pdf,.docx,.txt,.md" multiple={false} onFiles={(f) => upload(f[0])} />
            </div>
          )}
          {error && <p className="note warn-text">{error}</p>}
          {cv && fromCv.length === 0 && <p className="note">No positions could be read from your CV. Pick some from the list instead.</p>}
          <div className="picks">{fromCv.map((p) => <Pick key={p} on={!search.cvOff.includes(p)} onClick={() => toggleCvOff(p)}>{p}</Pick>)}</div>
        </>
      )}
      <p className="note info big"><Icon name="search" />{positions.length ? `Searching for ${positions.length}: ${positions.join(", ")}.` : "No positions chosen yet."}</p>
    </Card>
  );
}
