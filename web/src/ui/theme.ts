"use client";
import { useCallback, useEffect, useState } from "react";

export type Theme = "system" | "light" | "dark";
export const THEME_KEY = "utilityos.theme";

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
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
  }, []);
  return { theme, setTheme };
}
