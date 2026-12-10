import Icon from "../Icon/Icon";
import "./Card.scss";

/** A panel with an icon tile, a title, an optional subtitle, and an optional right control. */
export default function Card({ icon, title, subtitle, action, children, className = "" }) {
  return (
    <section className={`panel card ${className}`}>
      <header className="card-top">
        {icon && <span className="tile"><Icon name={icon} /></span>}
        <div className="grow">
          <h3>{title}</h3>
          {subtitle && <p className="note">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
