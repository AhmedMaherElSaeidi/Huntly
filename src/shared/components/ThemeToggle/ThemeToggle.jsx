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
    <div className="theme">
      <div className="quick">
        <button type="button" aria-label="Light mode" aria-pressed={!dark} onClick={() => choose("light")}>
          <Icon name="sun" />
        </button>
        <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={() => choose("dark")}>
          <Icon name="moon" />
        </button>
      </div>
    </div>
  );
}
