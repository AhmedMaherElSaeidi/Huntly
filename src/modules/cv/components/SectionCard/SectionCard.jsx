import Icon from "../../../../shared/components/Icon/Icon";
import "./SectionCard.scss";

/** Unified CV section card with icon, title, and right-aligned edit/remove/save controls. */
export default function SectionCard({ icon, title, editing = false, onEdit, onRemove, onSave, onCancel, children }) {
  return (
    <section className={`panel cv-card${editing ? " is-editing" : ""}`}>
      <header className="cv-card-head">
        <div className="cv-card-title">
          <span className="tile cv-tile"><Icon name={icon} /></span>
          <h3>{title}</h3>
        </div>
        <div className="cv-card-actions">
          {editing ? (
            <>
              <button type="button" className="cv-act-btn" onClick={onCancel}>Cancel</button>
              <button type="button" className="cv-act-btn primary" onClick={onSave}>
                <Icon name="check" /><span>Save</span>
              </button>
            </>
          ) : (
            <>
              {onEdit && (
                <button type="button" className="cv-edit-btn" onClick={onEdit} aria-label={`Edit ${title}`}>
                  <Icon name="pencil" /><span>Edit</span>
                </button>
              )}
              {onRemove && (
                <button type="button" className="cv-remove-btn" onClick={onRemove} aria-label={`Remove ${title}`} title={`Remove ${title}`}>
                  <Icon name="trash" /><span>Remove</span>
                </button>
              )}
            </>
          )}
        </div>
      </header>
      <div className="cv-card-body">{children}</div>
    </section>
  );
}
