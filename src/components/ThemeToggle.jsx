import { useAppStore } from "../store/useAppStore";
import Icon from "./ui/Icon";

export default function ThemeToggle() {
  const theme = useAppStore((s) => s.theme), setTheme = useAppStore((s) => s.setTheme);
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  return (
    <div className="theme">
      <div className="quick">
        <button aria-label="Light mode" aria-pressed={!dark} onClick={() => setTheme("light")}><Icon name="sun" /></button>
        <button aria-label="Dark mode" aria-pressed={dark} onClick={() => setTheme("dark")}><Icon name="moon" /></button>
      </div>
    </div>
  );
}
