import Icon from "../ui/Icon";

/** Unified CV section card with a consistent icon, title, and right-aligned edit action. */
export default function Block({ icon, title, editing = false, onEdit, onSave, onCancel, children }) {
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
            onEdit && (
              <button type="button" className="cv-edit-btn" onClick={onEdit} aria-label={`Edit ${title}`}>
                <Icon name="pencil" /><span>Edit</span>
              </button>
            )
          )}
        </div>
      </header>
      <div className="cv-card-body">{children}</div>
    </section>
  );
}
