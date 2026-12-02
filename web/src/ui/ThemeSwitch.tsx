"use client";
import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme, effectiveTheme } from "./theme";

/** One-click light/dark switch for the header. Settings still offers "System". */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [shown, setShown] = useState<"light" | "dark">("light");
  useEffect(() => {
    setShown(effectiveTheme(theme));
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setShown(mq.matches ? "dark" : "light");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  const next = shown === "dark" ? "light" : "dark";
  return (
    <button type="button" className="theme-switch" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => setTheme(next)}>
      <span className={`theme-switch-track is-${shown}`} aria-hidden="true">
        <span className="theme-switch-thumb">{shown === "dark" ? <Moon size={12} strokeWidth={2.2} /> : <Sun size={12} strokeWidth={2.2} />}</span>
      </span>
    </button>
  );
}
