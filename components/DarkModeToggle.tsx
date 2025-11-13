"use client";

import { useDarkMode } from "./DarkModeProvider";

export function DarkModeToggle() {
  const { isDark, toggle } = useDarkMode();

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-primary-200 bg-white dark:bg-gray-800 hover:bg-primary-50 dark:hover:bg-gray-700 transition-colors"
      aria-label="Toggle dark mode"
    >
      <div className="relative w-10 h-6 bg-gray-300 dark:bg-gray-600 rounded-full transition-colors">
        <div
          className={`absolute top-1 left-1 w-4 h-4 bg-primary rounded-full transition-transform ${
            isDark ? "translate-x-4" : ""
          }`}
        />
      </div>
      <span className="text-sm font-medium text-dark dark:text-gray-200">
        {isDark ? "🌙" : "☀️"}
      </span>
    </button>
  );
}
