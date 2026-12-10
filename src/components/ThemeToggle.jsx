import { useAppStore } from "../store/useAppStore";
import Icon from "./ui/Icon";

const OPTIONS = [["light", "Light"], ["system", "Auto"], ["dark", "Dark"]];

export default function ThemeToggle() {
  const theme = useAppStore((s) => s.theme), setTheme = useAppStore((s) => s.setTheme);
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  return (
    <div className="theme">
      <div className="quick">
        <button aria-label="Light mode" aria-pressed={!dark} onClick={() => setTheme("light")}><Icon name="sun" /></button>
        <button aria-label="Dark mode" aria-pressed={dark} onClick={() => setTheme("dark")}><Icon name="moon" /></button>
      </div>
      <div className="seg soft" role="radiogroup" aria-label="Theme">
        {OPTIONS.map(([v, label]) => (
          <button key={v} role="radio" aria-checked={theme === v} className={theme === v ? "on" : ""} onClick={() => setTheme(v)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
