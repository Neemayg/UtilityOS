"use client";
import { useCallback, useEffect, useState } from "react";

export type Theme = "system" | "light" | "dark";
export const THEME_KEY = "utilityos.theme";

export const THEME_EVENT = "utilityos:theme";

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
}

/** The theme actually showing right now (resolves "system"). */
export function effectiveTheme(t: Theme): "light" | "dark" {
  if (t !== "system") return t;
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}


function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function useTheme(): { theme: Theme; setTheme(t: Theme): void } {
  const [theme, setState] = useState<Theme>("system");
  useEffect(() => {
    const t = readTheme();
    setState(t);
    applyTheme(t);
    // Keep every switch on the page (header, Settings) in step.
    const onChange = (e: Event) => setState((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);
  const setTheme = useCallback((t: Theme) => {
    setState(t);
    applyTheme(t);
    try {
      if (t === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, t);
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: t }));
  }, []);
  return { theme, setTheme };
}
