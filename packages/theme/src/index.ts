export const THEME_STORAGE_KEY = "pdmmaxing.theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = Exclude<ThemePreference, "system">;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function getStoredThemePreference(storage: Pick<Storage, "getItem"> = localStorage): ThemePreference {
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(value) ? value : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches,
): ResolvedTheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

export function applyResolvedTheme(theme: ResolvedTheme, themeColors?: Partial<Record<ResolvedTheme, string>>) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const color = themeColors?.[theme];
  if (color) {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    meta?.setAttribute("content", color);
  }
}

export function setStoredThemePreference(
  preference: ThemePreference,
  storage: Pick<Storage, "setItem"> = localStorage,
) {
  try {
    storage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage may be unavailable (private mode or restrictive browser settings).
  }
}

export function initializeTheme(
  themeColors?: Partial<Record<ResolvedTheme, string>>,
): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => applyResolvedTheme(resolveTheme(getStoredThemePreference(), media.matches), themeColors);

  apply();
  media.addEventListener("change", apply);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) apply();
  };
  window.addEventListener("storage", handleStorage);

  return () => {
    media.removeEventListener("change", apply);
    window.removeEventListener("storage", handleStorage);
  };
}
