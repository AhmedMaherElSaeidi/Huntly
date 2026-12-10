import { useEffect } from "react";
import Icon from "../Icon/Icon";
import "./RightDrawer.scss";

export default function RightDrawer({ open, onClose, title = "Workspace", subtitle, initial = "J", children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="presentation">
      <aside
        className="right-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="drawer-head">
          <div className="drawer-user">
            <span className="drawer-avatar" aria-hidden="true">{initial}</span>
            <div className="grow">
              <h3>{title}</h3>
              {subtitle && <p className="note">{subtitle}</p>}
            </div>
          </div>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close side menu">
            <Icon name="x" />
          </button>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}
