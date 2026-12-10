import { useState } from "react";
import Block from "./Block";
import Icon from "../ui/Icon";
import { extractEntryLinks, formatUrlDisplay, linkLabelFor, normalizeUrl, prettyDate } from "./cvSections";

const SUB_ICONS = [
  [/project/, "folder"],
  [/certif|award|achiev/, "award"],
  [/language/, "globe"],
  [/course|training|publication/, "book"],
  [/interest|hobb/, "tag"],
];
const subIcon = (title) => SUB_ICONS.find(([re]) => re.test(title.toLowerCase()))?.[1] ?? "file";

function toDraftSection(s) {
  if (s.kind === "chips") {
    return {
      ...s,
      groupsDraft: (s.groups || []).map((g) => ({ label: g.label || "", raw: g.items.join(", ") })),
    };
  }
  if (s.kind === "text") {
    return { ...s, textDraft: (s.paragraphs || []).join("\n\n") };
  }
  return {
    ...s,
    entriesDraft: (s.entries || []).map((e) => {
      const { title, links } = extractEntryLinks(e);
      return {
        title,
        date: e.date || "",
        linksText: links.join(", "),
        linesText: (e.lines || []).map((l) => l.text).join("\n"),
      };
    }),
  };
}

function fromDraftSection(d) {
  if (d.kind === "chips") {
    const groups = d.groupsDraft
      .map((g) => ({ label: g.label.trim(), items: g.raw.split(",").map((x) => x.trim()).filter(Boolean) }))
      .filter((g) => g.items.length > 0);
    return groups.length ? { id: d.id, title: d.title, kind: "chips", groups } : null;
  }
  if (d.kind === "text") {
    const paragraphs = d.textDraft.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
    return paragraphs.length ? { id: d.id, title: d.title, kind: "text", paragraphs } : null;
  }
  const entries = d.entriesDraft
    .map((e) => ({
      title: e.title.trim(),
      date: prettyDate(e.date),
      links: e.linksText.split(",").map((x) => x.trim()).filter(Boolean),
      lines: e.linesText.split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ type: "li", text })),
    }))
    .filter((e) => e.title || e.links.length || e.lines.length);
  return entries.length ? { id: d.id, title: d.title, kind: "entries", entries } : null;
}

/** "Additional Information": Projects, Certifications, Languages, Courses, Publications, etc. */
export default function CvAdditionalBlock({ sections, profileSkills, hl, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const startEdit = () => { setDraft(sections.map(toDraftSection)); setEditing(true); };
  const cancel = () => setEditing(false);
  const save = () => {
    onSave(draft.map(fromDraftSection).filter(Boolean));
    setEditing(false);
  };

  const updateSec = (idx, patch) => setDraft(draft.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const removeSec = (idx) => setDraft(draft.filter((_, i) => i !== idx));

  return (
    <Block icon="layers" title="Additional Information" editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((s, idx) => (
            <div key={s.id || idx} className="cv-edit-entry">
              <div className="cv-edit-group-row">
                <input type="text" value={s.title} onChange={(e) => updateSec(idx, { title: e.target.value })} placeholder="Section title" />
                <button type="button" className="cv-act-btn" onClick={() => removeSec(idx)}>Remove</button>
              </div>
              {s.kind === "chips" && s.groupsDraft.map((g, gi) => (
                <div key={gi} className="cv-edit-group">
                  {g.label && <span className="cv-field-label">{g.label}</span>}
                  <input type="text" value={g.raw} onChange={(e) => {
                    const groupsDraft = s.groupsDraft.map((x, k) => (k === gi ? { ...x, raw: e.target.value } : x));
                    updateSec(idx, { groupsDraft });
                  }} placeholder="Comma-separated items" />
                </div>
              ))}
              {s.kind === "text" && (
                <textarea className="cv-textarea" rows={3} value={s.textDraft} onChange={(e) => updateSec(idx, { textDraft: e.target.value })} />
              )}
              {s.kind === "entries" && s.entriesDraft.map((ent, ei) => (
                <div key={ei} className="cv-edit-subentry">
                  {(ent.title || ent.linksText || s.entriesDraft.length > 1) && (
                    <div className="cv-edit-grid">
                      <input type="text" value={ent.title} onChange={(e) => {
                        const entriesDraft = s.entriesDraft.map((x, k) => (k === ei ? { ...x, title: e.target.value } : x));
                        updateSec(idx, { entriesDraft });
                      }} placeholder="Title (optional)" />
                      <input type="text" value={ent.date} onChange={(e) => {
                        const entriesDraft = s.entriesDraft.map((x, k) => (k === ei ? { ...x, date: e.target.value } : x));
                        updateSec(idx, { entriesDraft });
                      }} placeholder="Date (optional)" />
                      <input type="text" value={ent.linksText} onChange={(e) => {
                        const entriesDraft = s.entriesDraft.map((x, k) => (k === ei ? { ...x, linksText: e.target.value } : x));
                        updateSec(idx, { entriesDraft });
                      }} placeholder="Links (comma-separated URLs)" />
                    </div>
                  )}
                  <textarea className="cv-textarea" rows={Math.min(5, Math.max(2, ent.linesText.split("\n").length))} value={ent.linesText}
                    onChange={(e) => {
                      const entriesDraft = s.entriesDraft.map((x, k) => (k === ei ? { ...x, linesText: e.target.value } : x));
                      updateSec(idx, { entriesDraft });
                    }} placeholder="One item per line" />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="cv-add-list">
          {sections.map((s, idx) => (
            <div key={s.id || idx} className="cv-add-sec">
              <div className="cv-add-head">
                <Icon name={subIcon(s.title)} />
                <h4>{s.title}</h4>
              </div>

              {s.kind === "chips" && (
                <div className="cv-skill-groups">
                  {s.groups.map((g, gi) => (
                    <div key={gi} className="cv-skill-group">
                      {g.label && <span className="cv-skill-cat">{g.label}</span>}
                      <div className="cv-chips">
                        {g.items.map((item, k) => (
                          <span key={k} className={item.toLowerCase() in profileSkills ? "cv-chip hit" : "cv-chip"}>{item}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {s.kind === "text" && (
                <div className="cv-summary">
                  {s.paragraphs.map((p, k) => <p key={k} className="cv-para">{hl(p)}</p>)}
                </div>
              )}

              {s.kind === "entries" && (
                <div className="cv-add-entries">
                  {s.entries.map((e, ei) => {
                    const bullets = e.lines.filter((l) => l.type === "li");
                    const notes = e.lines.filter((l) => l.type === "ln");
                    const date = prettyDate(e.date);
                    const { title, links } = extractEntryLinks(e);
                    return (
                      <article key={ei} className="cv-add-entry">
                        {(title || date || links.length > 0) && (
                          <div className="cv-exp-head">
                            <div className="cv-add-title-wrap">
                              {title && <h5>{hl(title)}</h5>}
                              {links.length > 0 && (
                                <div className="cv-link-pills">
                                  {links.map((u, li) => (
                                    <a key={li} className="cv-link-pill" href={normalizeUrl(u)} target="_blank" rel="noreferrer">
                                      <Icon name="link" />
                                      <span>{linkLabelFor(u) === "Portfolio URL" ? formatUrlDisplay(u) : `${linkLabelFor(u)} · ${formatUrlDisplay(u)}`}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                            {date && <span className="cv-date-pill">{date}</span>}
                          </div>
                        )}
                        {notes.map((n, k) => <p key={k} className="cv-note-line">{hl(n.text)}</p>)}
                        {bullets.length > 0 && (
                          <ul className="cv-bullets">
                            {bullets.map((b, k) => <li key={k}>{hl(b.text)}</li>)}
                          </ul>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Block>
  );
}
