import { useAppStore } from "../store/useAppStore";
import ThemeToggle from "./ThemeToggle";
import Icon from "./ui/Icon";

const NAV = [["hunt", "Search", "search"], ["profile", "CV", "file"]];

export default function Header({ view, onView }) {
  const initial = useAppStore((s) => (s.cv?.edits?.personal?.fullName || s.cv?.sections?.personal?.fullName || s.cv?.name)?.[0]?.toUpperCase()) || "J";
  return (
    <header className="header">
      <div className="brand">
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
          <defs><linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a62a0" /><stop offset="1" stopColor="#1c3561" /></linearGradient></defs>
          <path d="M14 11V9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2" fill="none" stroke="url(#logo-g)" strokeWidth="3" />
          <rect x="4" y="11" width="32" height="23" rx="5" fill="url(#logo-g)" />
          <path d="M4 21h32" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
          <rect x="17" y="18" width="6" height="7" rx="2" fill="#fff" />
        </svg>
        <span>Huntly</span>
      </div>
      <nav>
        {NAV.map(([k, label, icon]) => (
          <button key={k} className={view === k ? "navlink on" : "navlink"} onClick={() => onView(k)}><Icon name={icon} />{label}</button>
        ))}
      </nav>
      <ThemeToggle />
      <span className="avatar" aria-hidden="true">{initial}</span>
    </header>
  );
}
