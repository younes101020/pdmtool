import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import {
  applyResolvedTheme,
  getStoredThemePreference,
  initializeTheme,
  resolveTheme,
  setStoredThemePreference,
  type ResolvedTheme,
  type ThemePreference,
} from "./index";

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
  themeColors,
}: PropsWithChildren<{ themeColors?: Partial<Record<ResolvedTheme, string>> }>) {
  const [preference, setPreferenceState] = useState(getStoredThemePreference);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(getStoredThemePreference()),
  );

  useEffect(() => initializeTheme(themeColors), [themeColors]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setResolvedTheme(resolveTheme(preference, media.matches));
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  useEffect(() => {
    applyResolvedTheme(resolvedTheme, themeColors);
  }, [resolvedTheme, themeColors]);

  function setPreference(next: ThemePreference) {
    setPreferenceState(next);
    setStoredThemePreference(next);
  }

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context) return context;
  const preference = getStoredThemePreference();
  return {
    preference,
    resolvedTheme: resolveTheme(preference),
    setPreference(next: ThemePreference) {
      setStoredThemePreference(next);
      applyResolvedTheme(resolveTheme(next));
    },
  };
}
