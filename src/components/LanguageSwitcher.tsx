"use client";

import { Languages } from "lucide-react";

import { useLanguage } from "@/components/LanguageProvider";
import type { InterfaceLanguage } from "@/lib/i18n";

const choices: Array<{ language: InterfaceLanguage; label: string }> = [
  { language: "en", label: "英" },
  { language: "zh", label: "汉" },
];

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      aria-label={t("language.label")}
      className="inline-flex items-center gap-1 rounded-md border border-line bg-white p-1"
      role="group"
    >
      <Languages aria-hidden="true" className="mx-1 h-4 w-4 text-muted" />
      {choices.map((choice) => {
        const isActive = choice.language === language;
        return (
          <button
            key={choice.language}
            type="button"
            aria-pressed={isActive}
            onClick={() => setLanguage(choice.language)}
            className={`rounded px-2 py-1 text-xs font-semibold transition-colors ${
              isActive ? "bg-accent text-white" : "text-muted hover:bg-panel hover:text-ink"
            }`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}
