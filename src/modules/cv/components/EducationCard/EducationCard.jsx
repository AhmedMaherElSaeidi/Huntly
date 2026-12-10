import { useState } from "react";
import Icon from "../../../../shared/components/Icon/Icon";
import SectionCard from "../SectionCard/SectionCard";
import DateRangeFields from "../DateRangeFields/DateRangeFields";
import { formatDateRange, parseDateRange } from "../../utils/cvSections";
import "./EducationCard.scss";

const EMPTY_EDU = { degree: "", institution: "", location: "", from: "", to: "", present: false, gpa: "", detailsText: "" };

export default function EducationCard({ entries, hl, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const startEdit = () => {
    const list = entries.map((e) => ({
      ...e,
      ...parseDateRange(e.date),
      detailsText: (e.details || []).join("\n"),
    }));
    setDraft(list.length ? list : [{ ...EMPTY_EDU }]);
    setEditing(true);
  };

  const save = () => {
    const cleaned = draft
      .map((e) => ({
        degree: e.degree.trim(),
        institution: e.institution.trim(),
        location: e.location.trim(),
        date: formatDateRange(e),
        gpa: e.gpa.trim(),
        details: e.detailsText.split("\n").map((l) => l.trim()).filter(Boolean),
      }))
      .filter((e) => e.degree || e.institution || e.details.length);
    onSave(cleaned);
    setEditing(false);
  };

  const update = (idx, patch) => setDraft(draft.map((e, i) => (i === idx ? { ...e, ...patch } : e)));

  return (
    <SectionCard icon="cap" title="Education" editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((e, idx) => (
            <div key={idx} className="cv-edit-entry">
              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>Degree</span>
                  <input type="text" value={e.degree} onChange={(ev) => update(idx, { degree: ev.target.value })} placeholder="e.g. B.Sc. Computer Science" />
                </label>
                <label className="cv-edit-field">
                  <span>University / Institution</span>
                  <input type="text" value={e.institution} onChange={(ev) => update(idx, { institution: ev.target.value })} placeholder="University name" />
                </label>
                <label className="cv-edit-field">
                  <span>Location</span>
                  <input type="text" value={e.location} onChange={(ev) => update(idx, { location: ev.target.value })} placeholder="City, Country" />
                </label>
                <label className="cv-edit-field">
                  <span>GPA (optional)</span>
                  <input type="text" value={e.gpa} onChange={(ev) => update(idx, { gpa: ev.target.value })} placeholder="e.g. 3.85/4.0" />
                </label>
              </div>
              <DateRangeFields from={e.from} to={e.to} present={e.present} onChange={(range) => update(idx, range)} />
              <label className="cv-edit-field">
                <span>Additional Details (optional, one per line)</span>
                <textarea className="cv-textarea" rows={2} value={e.detailsText} onChange={(ev) => update(idx, { detailsText: ev.target.value })} />
              </label>
              <div className="cv-edit-foot">
                <button type="button" className="cv-act-btn" onClick={() => setDraft(draft.filter((_, i) => i !== idx))}>Remove entry</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, { ...EMPTY_EDU }])}>+ Add education</button>
          </div>
        </div>
      ) : entries.length > 0 ? (
        <div className="cv-edu-list">
          {entries.map((e, i) => (
            <article key={i} className="cv-edu-item">
              <div className="cv-exp-head">
                <div className="cv-exp-primary">
                  <h4>{hl(e.degree)}</h4>
                  {(e.institution || e.location) && (
                    <div className="cv-exp-meta">
                      {e.institution && <span className="cv-company">{hl(e.institution)}</span>}
                      {e.institution && e.location && <span className="cv-sep" aria-hidden="true">·</span>}
                      {e.location && <span className="cv-loc"><Icon name="pin" />{e.location}</span>}
                    </div>
                  )}
                </div>
                {(e.date || e.gpa) && (
                  <div className="cv-edu-badges">
                    {e.date && <span className="cv-date-pill">{e.date}</span>}
                    {e.gpa && <span className="cv-gpa-pill">GPA: {e.gpa}</span>}
                  </div>
                )}
              </div>
              {e.details?.length > 0 && (
                <ul className="cv-bullets">
                  {e.details.map((d, k) => <li key={k}>{hl(d)}</li>)}
                </ul>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="cv-empty">No education added yet. Click Edit to add a degree.</p>
      )}
    </SectionCard>
  );
}
