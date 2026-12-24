import { beforeEach, describe, expect, it } from "vitest";
import {
  applyResolvedTheme,
  getStoredThemePreference,
  resolveTheme,
  setStoredThemePreference,
  THEME_STORAGE_KEY,
} from "./index";

describe("shared theme", () => {
  beforeEach(() => localStorage.clear());

  it("defaults to system and validates stored preferences", () => {
    expect(getStoredThemePreference()).toBe("system");
    localStorage.setItem(THEME_STORAGE_KEY, "invalid");
    expect(getStoredThemePreference()).toBe("system");
  });

  it("persists and resolves explicit preferences", () => {
    setStoredThemePreference("dark");
    expect(getStoredThemePreference()).toBe("dark");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("resolves system preference", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("applies resolved theme and color scheme", () => {
    applyResolvedTheme("dark", { dark: "#111111", light: "#ffffff" });
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });
});
