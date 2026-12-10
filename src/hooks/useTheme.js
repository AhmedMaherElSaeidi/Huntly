import { useEffect } from "react";
import { useAppStore } from "../store/useAppStore";

/** Keeps <html data-theme> in sync with the saved choice, and follows the OS when set to "system". */
export function useTheme() {
  const theme = useAppStore((s) => s.theme);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "dark" || (theme === "system" && mq.matches) ? "dark" : "light"; };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
}
