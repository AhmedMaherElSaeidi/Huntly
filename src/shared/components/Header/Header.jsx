import { NavLink } from "react-router-dom";
import logoUrl from "../../../assets/huntly-logo.svg";
import Icon from "../Icon/Icon";
import "./Header.scss";

export default function Header({ initial = "J", resultsCount = 0, drawerOpen = false, onOpenDrawer }) {
  return (
    <header className="header">
      <div className="brand">
        <img src={logoUrl} width="40" height="40" alt="" aria-hidden="true" />
        <span>Huntly</span>
      </div>
      <nav aria-label="Main navigation">
        <NavLink to="/search" end className={({ isActive }) => (isActive ? "navlink on" : "navlink")}>
          <Icon name="search" />
          <span>Search</span>
        </NavLink>
        <NavLink to="/search/results" className={({ isActive }) => (isActive ? "navlink on" : "navlink")}>
          <Icon name="list" />
          <span>Results</span>
          {resultsCount > 0 && <span className="nav-badge">{resultsCount}</span>}
        </NavLink>
        <NavLink to="/cv" className={({ isActive }) => (isActive ? "navlink on" : "navlink")}>
          <Icon name="file" />
          <span>CV</span>
        </NavLink>
      </nav>
      <button
        type="button"
        className="avatar"
        onClick={onOpenDrawer}
        aria-label="Open settings and tools"
        aria-expanded={drawerOpen}
      >
        {initial}
      </button>
    </header>
  );
}
