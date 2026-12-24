import { useTheme } from "./react";

const options = [
  { value: "light", label: "Clair" },
  { value: "system", label: "Système" },
  { value: "dark", label: "Sombre" },
] as const;

export function ThemeSelector() {
  const { preference, setPreference } = useTheme();
  return (
    <fieldset className="theme-selector">
      <legend>Thème</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={preference === option.value}
          onClick={() => setPreference(option.value)}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}
