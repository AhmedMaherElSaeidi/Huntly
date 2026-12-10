import { useEffect, useState } from "react";
import Icon from "../Icon/Icon";
import "./ThemeToggle.scss";

function resolveDark(theme) {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("jh-theme") || "system"; } catch { return "system"; }
  });

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = resolveDark(theme) ? "dark" : "light"; };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const choose = (next) => {
    try { localStorage.setItem("jh-theme", next); } catch { /* ignore */ }
    setTheme(next);
  };

  const dark = resolveDark(theme);

  return (
    <div className="panel theme-card">
      <div className="theme-row">
        <div>
          <h4>Appearance</h4>
          <p className="note">Switch between light and dark mode</p>
        </div>
        <div className="quick" role="group" aria-label="Theme">
          <button type="button" aria-label="Light mode" aria-pressed={!dark} onClick={() => choose("light")}>
            <Icon name="sun" />
            <span>Light</span>
          </button>
          <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={() => choose("dark")}>
            <Icon name="moon" />
            <span>Dark</span>
          </button>
        </div>
      </div>
    </div>
  );
}
