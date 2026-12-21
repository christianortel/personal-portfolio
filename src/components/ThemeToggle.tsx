import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={"theme-btn " + className}
      title="Switch light or dark mode"
      data-toggle-theme=""
    >
      <span className="to-light">
        <Sun aria-hidden="true" />
        <span className="sr-only">Switch to light mode</span>
      </span>
      <span className="to-dark">
        <Moon aria-hidden="true" />
        <span className="sr-only">Switch to dark mode</span>
      </span>
    </button>
  );
}
