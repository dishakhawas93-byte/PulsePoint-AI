import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  onThemeChange?: (isDark: boolean) => void;
}

export default function ThemeToggle({ onThemeChange }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("pulsepoint-theme");
      if (saved !== null) {
        return saved === "dark";
      }
    } catch (e) {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("pulsepoint-theme", isDark ? "dark" : "light");
    } catch (e) {
      // ignore
    }
    if (onThemeChange) {
      onThemeChange(isDark);
    }
  }, [isDark, onThemeChange]);

  return (
    <button
      id="theme-toggle-btn"
      onClick={() => setIsDark(!isDark)}
      className="relative w-20 h-9 rounded-full bg-slate-200/80 dark:bg-slate-800/80 border border-slate-300/50 dark:border-slate-700 cursor-pointer transition-all duration-300 hover:shadow-sm focus:outline-none flex items-center shrink-0"
      aria-label="Toggle theme"
    >
      {/* Sliding background indicator, perfectly sized and aligned with 4px margin */}
      <span
        className={`absolute top-1 left-1 w-7 h-7 rounded-full bg-white dark:bg-indigo-600 shadow-sm transition-transform duration-300 ease-out ${
          isDark ? "translate-x-[44px]" : "translate-x-0"
        }`}
      />
      
      {/* Sun Icon: Left side, centered in the left cell */}
      <div className="absolute left-1 top-1 w-7 h-7 flex items-center justify-center z-10 pointer-events-none">
        <Sun className={`w-4 h-4 text-amber-500 transition-all duration-300 ${isDark ? "opacity-35 scale-90" : "opacity-100 scale-100"}`} />
      </div>

      {/* Moon Icon: Right side, centered in the right cell */}
      <div className="absolute right-1 top-1 w-7 h-7 flex items-center justify-center z-10 pointer-events-none">
        <Moon className={`w-4 h-4 text-slate-500 dark:text-white transition-all duration-300 ${isDark ? "opacity-100 scale-100" : "opacity-35 scale-90"}`} />
      </div>
    </button>
  );
}
