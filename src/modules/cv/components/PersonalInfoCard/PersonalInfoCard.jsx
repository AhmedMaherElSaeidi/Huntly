import { useState } from "react";
import SectionCard from "../SectionCard/SectionCard";
import { formatUrlDisplay, isUrlLike, normalizeUrl } from "../../utils/cvSections";
import "./PersonalInfoCard.scss";

const EDIT_FIELDS = [
  ["fullName", "Full Name", "text"],
  ["title", "Title", "text"],
  ["email", "Email", "email"],
  ["phone", "Phone", "text"],
  ["location", "Location", "text"],
  ["linkedin", "LinkedIn", "text"],
  ["github", "GitHub", "text"],
  ["portfolio", "Portfolio", "text"],
];

export default function PersonalInfoCard({ personal, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(personal);

  const startEdit = () => {
    setDraft({ ...personal, extra: (personal.extra || []).map((e) => ({ ...e })) });
    setEditing(true);
  };

  const save = () => {
    onSave({
      ...draft,
      fullName: draft.fullName.trim(),
      title: draft.title.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      location: draft.location.trim(),
      linkedin: draft.linkedin.trim(),
      github: draft.github.trim(),
      portfolio: draft.portfolio.trim(),
      extra: (draft.extra || [])
        .map((e) => ({
          ...e,
          label: e.label.trim() || "Extra",
          value: e.value.trim(),
          isLink: e.isLink || isUrlLike(e.value.trim()),
        }))
        .filter((e) => e.value),
    });
    setEditing(false);
  };

  const fields = [
    personal.fullName && { label: "Full Name", value: personal.fullName },
    personal.title && { label: "Title", value: personal.title },
    personal.email && { label: "Email", value: personal.email, href: `mailto:${personal.email}` },
    personal.phone && { label: "Phone", value: personal.phone },
    personal.location && { label: "Location", value: personal.location },
    personal.linkedin && { label: "LinkedIn", value: formatUrlDisplay(personal.linkedin), href: normalizeUrl(personal.linkedin) },
    personal.github && { label: "GitHub", value: formatUrlDisplay(personal.github), href: normalizeUrl(personal.github) },
    personal.portfolio && { label: "Portfolio", value: formatUrlDisplay(personal.portfolio), href: normalizeUrl(personal.portfolio) },
    ...(personal.extra || [])
      .filter((e) => e.value)
      .map((e) =>
        e.isLink || isUrlLike(e.value)
          ? { label: e.label || "Extra Link", value: formatUrlDisplay(e.value), href: normalizeUrl(e.value) }
          : { label: e.label || "Other", value: e.value }
      ),
  ].filter(Boolean);

  return (
    <SectionCard icon="user" title="Personal Information" editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          <div className="cv-edit-grid">
            {EDIT_FIELDS.map(([key, label, type]) => (
              <label key={key} className="cv-edit-field">
                <span>{label}</span>
                <input type={type} value={draft[key] || ""} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} placeholder={label} />
              </label>
            ))}
          </div>
          {(draft.extra || []).map((item, idx) => (
            <div key={idx} className="cv-edit-group-row">
              <input
                type="text"
                value={item.label || ""}
                onChange={(e) => setDraft({ ...draft, extra: draft.extra.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })}
                placeholder="Label (e.g. Behance)"
              />
              <input
                type="text"
                value={item.value || ""}
                onChange={(e) => setDraft({ ...draft, extra: draft.extra.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)) })}
                placeholder="URL or value"
              />
              <button
                type="button"
                className="cv-act-btn"
                onClick={() => setDraft({ ...draft, extra: draft.extra.filter((_, i) => i !== idx) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="cv-act-btn"
              onClick={() => setDraft({ ...draft, extra: [...(draft.extra || []), { label: "", value: "", isLink: true }] })}
            >
              + Add extra link / field
            </button>
          </div>
        </div>
      ) : fields.length > 0 ? (
        <div className="cv-info-grid">
          {fields.map((f, i) => (
            <div key={i} className="cv-field">
              <span className="cv-field-label">{f.label}</span>
              {f.href ? (
                <a className="cv-field-link" href={f.href} target={f.href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer">
                  {f.value}
                </a>
              ) : (
                <span className="cv-field-val">{f.value}</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="cv-empty">No personal information added yet. Click Edit to fill in your name, contact details, and links.</p>
      )}
    </SectionCard>
  );
}
