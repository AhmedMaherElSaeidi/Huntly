import { useMemo, useState } from "react";
import Card from "../../../../shared/components/Card/Card";
import FilePick from "../../../../shared/components/FilePick/FilePick";
import { useCvStore } from "../../cvStore";
import { findTerms } from "../../cvService";
import { useSearchStore } from "../../../search/searchStore";
import { getCvPositions } from "../../../search/searchService";
import "./CvPanel.scss";

export default function CvPanel() {
  const cv = useCvStore((s) => s.cv);
  const busy = useCvStore((s) => s.busy);
  const error = useCvStore((s) => s.error);
  const uploadCv = useCvStore((s) => s.uploadCv);
  const createBlankCv = useCvStore((s) => s.createBlankCv);
  const removeCv = useCvStore((s) => s.removeCv);

  const skills = useSearchStore((s) => s.profile.skills);
  const populateFromCv = useSearchStore((s) => s.populateFromCv);

  const [drag, setDrag] = useState(false);

  const counts = useMemo(
    () =>
      cv && {
        skills: findTerms(cv.text, Object.keys(skills)).length,
        positions: getCvPositions(cv).length,
      },
    [cv, skills]
  );

  const handleUpload = async (file) => {
    await uploadCv(file, skills);
    const nextCv = useCvStore.getState().cv;
    if (nextCv) populateFromCv(nextCv, { replace: true });
  };

  const title = cv?.scratch
    ? cv.edits?.personal?.fullName || cv.sections?.personal?.fullName || "Custom CV"
    : cv?.name;

  return (
    <Card className="cv" icon="file" title="Your CV" subtitle="Used to suggest positions and rank jobs">
      <div
        className={`drop ${drag ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleUpload(e.dataTransfer.files[0]); }}
      >
        {busy ? (
          <p>Reading your CV...</p>
        ) : cv ? (
          <>
            <p><b>{title}</b></p>
            <p>
              {cv.scratch && !cv.text.trim()
                ? "Fill out your sections on the right, then download as PDF."
                : `Found ${counts.skills} skills and ${counts.positions} positions.${cv.added > 0 ? ` ${cv.added} new skills were added to your ranking.` : ""}`}
            </p>
          </>
        ) : (
          <>
            <p><b>Drop your CV here</b></p>
            <p>PDF, Word or text, or build one from scratch. It stays in your browser.</p>
          </>
        )}
        <div className="row center">
          <FilePick
            label={cv ? "Replace" : "Choose file"}
            accept=".pdf,.docx,.txt,.md"
            multiple={false}
            className={cv ? "btn" : "btn primary"}
            onFiles={(f) => handleUpload(f[0])}
          />
          {!cv && <button type="button" className="btn" onClick={createBlankCv}>Build from scratch</button>}
          {cv && <button type="button" className="btn" onClick={removeCv}>Remove</button>}
        </div>
      </div>
      {error && <p className="note warn-text">{error}</p>}
      {cv && <p className="note">Your positions now appear on the Search page under "From my CV".</p>}
    </Card>
  );
}
