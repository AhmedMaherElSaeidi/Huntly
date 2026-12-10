import { useMemo, useState } from "react";
import Card from "../../../../shared/components/Card/Card";
import FilePick from "../../../../shared/components/FilePick/FilePick";
import Icon from "../../../../shared/components/Icon/Icon";
import { PRESET_POSITIONS } from "../../config/positions";
import { getCvPositions, getSearchPlan } from "../../searchService";
import { useSearchStore } from "../../searchStore";
import { useCvStore } from "../../../cv/cvStore";
import "./PositionsCard.scss";

const SOURCES = [
  ["selected", "My titles", "list"],
  ["cv", "From my CV", "file"],
  ["both", "Both", null],
];

const Pick = ({ on, onClick, children }) => (
  <button type="button" className="pick lg" aria-pressed={on} onClick={onClick}>
    {on && <Icon name="check" />}
    {children}
  </button>
);

export default function PositionsCard() {
  const search = useSearchStore((s) => s.search);
  const skills = useSearchStore((s) => s.profile.skills);
  const setPositionSource = useSearchStore((s) => s.setPositionSource);
  const togglePosition = useSearchStore((s) => s.togglePosition);
  const addPosition = useSearchStore((s) => s.addPosition);
  const removePosition = useSearchStore((s) => s.removePosition);
  const toggleCvOff = useSearchStore((s) => s.toggleCvOff);
  const populateFromCv = useSearchStore((s) => s.populateFromCv);

  const cv = useCvStore((s) => s.cv);
  const hasCv = Boolean(cv);
  const busy = useCvStore((s) => s.busy);
  const error = useCvStore((s) => s.error);
  const uploadCv = useCvStore((s) => s.uploadCv);

  const [custom, setCustom] = useState("");

  const { positions } = useMemo(() => getSearchPlan(search, cv), [search, cv]);
  const fromCv = useMemo(() => (hasCv ? getCvPositions(cv) : []), [hasCv, cv]);

  const showList = search.positionSource !== "cv";
  const showCv = search.positionSource !== "selected";
  const customItems = (search.positions || []).filter((p) => !PRESET_POSITIONS.includes(p));

  const add = () => {
    if (custom.trim()) {
      addPosition(custom.trim());
      setCustom("");
    }
  };

  const handleUpload = async (file) => {
    await uploadCv(file, skills);
    const nextCv = useCvStore.getState().cv;
    if (nextCv) populateFromCv(nextCv, { replace: true });
  };

  const seg = (
    <div className="seg fill" role="radiogroup" aria-label="Where positions come from">
      {SOURCES.map(([v, l, icon]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={search.positionSource === v}
          className={search.positionSource === v ? "on" : ""}
          onClick={() => setPositionSource(v)}
        >
          {icon && <Icon name={icon} />}
          {l}
        </button>
      ))}
    </div>
  );

  return (
    <Card icon="briefcase" title="Positions" subtitle="Target roles from your titles, CV, or both">
      {seg}

      {showList && (
        <>
          <div className="picks">
            {PRESET_POSITIONS.map((p) => (
              <Pick key={p} on={search.positions.includes(p)} onClick={() => togglePosition(p)}>{p}</Pick>
            ))}
            {customItems.map((p) => (
              <span key={p} className="pick-custom">
                <Pick on={search.positions.includes(p)} onClick={() => togglePosition(p)}>{p}</Pick>
                <button
                  type="button"
                  className="pick-del"
                  aria-label={`Delete ${p}`}
                  onClick={() => removePosition(p)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="add-row">
            <span className="input-wrap lead">
              <Icon name="plusCircle" />
              <input
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && add()}
                placeholder="Add your own title"
              />
            </span>
            <button type="button" className="btn soft" onClick={add}>Add</button>
          </div>
        </>
      )}

      {showCv && (
        <>
          {showList && <h4>Found in your CV</h4>}
          {!hasCv && (
            <div className="row center">
              <FilePick label={busy ? "Reading..." : "Upload your CV"} accept=".pdf,.docx,.txt,.md" multiple={false} onFiles={(f) => handleUpload(f[0])} />
            </div>
          )}
          {error && <p className="note warn-text">{error}</p>}
          {hasCv && fromCv.length === 0 && (
            <p className="note">No positions could be read from your CV. Switch to "My titles" or "Both".</p>
          )}
          <div className="picks">
            {fromCv.map((p) => (
              <Pick key={p} on={!search.cvOff.includes(p)} onClick={() => toggleCvOff(p)}>{p}</Pick>
            ))}
          </div>
        </>
      )}

      <p className="note info big">
        <Icon name="search" />
        {positions.length ? `Searching for ${positions.length}: ${positions.join(", ")}.` : "No positions chosen yet."}
      </p>
    </Card>
  );
}
