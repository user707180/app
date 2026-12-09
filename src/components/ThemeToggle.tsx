import { useTheme } from "../theme/useTheme";
import { isThemePreference } from "../theme/theme";

export function ThemeToggle() {
  const { preference, setPreference } = useTheme();

  return (
    <label className="inline-flex items-center">
      <span className="sr-only">Theme</span>
      <select
        value={preference}
        onChange={(event) => {
          if (isThemePreference(event.target.value))
            setPreference(event.target.value);
        }}
        className="rounded-md border border-neutral-200 bg-transparent px-2 py-1 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-300"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
