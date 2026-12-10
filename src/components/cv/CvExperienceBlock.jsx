import { useState } from "react";
import Block from "./Block";
import Icon from "../ui/Icon";
import { calcDuration, prettyDate } from "./cvSections";

const EMPTY_EXP = { jobTitle: "", company: "", location: "", date: "", duration: "", bulletsText: "", notes: [] };

/** "Experience": compact timeline of structured job entries with inline editing. */
export default function CvExperienceBlock({ entries, hl, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const startEdit = () => {
    setDraft(entries.map((e) => ({
      ...e,
      bulletsText: [...(e.notes || []), ...(e.bullets || [])].join("\n"),
    })));
    setEditing(true);
  };
  const cancel = () => setEditing(false);
  const save = () => {
    const cleaned = draft
      .map((e) => ({
        jobTitle: e.jobTitle.trim(),
        company: e.company.trim(),
        location: e.location.trim(),
        date: prettyDate(e.date),
        duration: calcDuration(e.date) || e.duration || "",
        bullets: e.bulletsText.split("\n").map((l) => l.trim()).filter(Boolean),
        notes: [],
      }))
      .filter((e) => e.jobTitle || e.company || e.bullets.length);
    onSave(cleaned);
    setEditing(false);
  };

  const update = (idx, patch) => setDraft(draft.map((e, i) => (i === idx ? { ...e, ...patch } : e)));
  const remove = (idx) => setDraft(draft.filter((_, i) => i !== idx));

  return (
    <Block icon="briefcase" title="Experience" editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((e, idx) => (
            <div key={idx} className="cv-edit-entry">
              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>Job Title</span>
                  <input type="text" value={e.jobTitle} onChange={(ev) => update(idx, { jobTitle: ev.target.value })} placeholder="Job Title" />
                </label>
                <label className="cv-edit-field">
                  <span>Company</span>
                  <input type="text" value={e.company} onChange={(ev) => update(idx, { company: ev.target.value })} placeholder="Company" />
                </label>
                <label className="cv-edit-field">
                  <span>Location</span>
                  <input type="text" value={e.location} onChange={(ev) => update(idx, { location: ev.target.value })} placeholder="City, Country or Remote" />
                </label>
                <label className="cv-edit-field">
                  <span>Employment Duration</span>
                  <input type="text" value={e.date} onChange={(ev) => update(idx, { date: ev.target.value, duration: "" })} placeholder="e.g. Jan 2022 – Present" />
                </label>
              </div>
              <label className="cv-edit-field">
                <span>Responsibilities & Achievements (one per line)</span>
                <textarea className="cv-textarea" rows={4} value={e.bulletsText} onChange={(ev) => update(idx, { bulletsText: ev.target.value })} />
              </label>
              <div className="cv-edit-foot">
                <button type="button" className="cv-act-btn" onClick={() => remove(idx)}>Remove entry</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, { ...EMPTY_EXP }])}>+ Add experience</button>
          </div>
        </div>
      ) : (
        <div className="cv-timeline">
          {entries.map((e, i) => {
            const period = [e.date, e.duration].filter(Boolean).join(" · ");
            return (
              <article key={i} className="cv-tl-item">
                <div className="cv-tl-track" aria-hidden="true">
                  <span className="cv-tl-dot" />
                </div>
                <div className="cv-tl-content">
                  <div className="cv-exp-head">
                    <div className="cv-exp-primary">
                      <h4>{hl(e.jobTitle)}</h4>
                      {(e.company || e.location) && (
                        <div className="cv-exp-meta">
                          {e.company && <span className="cv-company">{hl(e.company)}</span>}
                          {e.company && e.location && <span className="cv-sep" aria-hidden="true">·</span>}
                          {e.location && <span className="cv-loc"><Icon name="pin" />{e.location}</span>}
                        </div>
                      )}
                    </div>
                    {period && <span className="cv-date-pill">{period}</span>}
                  </div>
                  {e.notes?.map((n, k) => <p key={k} className="cv-note-line">{hl(n)}</p>)}
                  {e.bullets?.length > 0 && (
                    <ul className="cv-bullets">
                      {e.bullets.map((b, k) => <li key={k}>{hl(b)}</li>)}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Block>
  );
}
