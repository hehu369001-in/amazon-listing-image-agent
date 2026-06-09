"use client";

import { useLanguage } from "@/components/LanguageProvider";

export function PageIntro() {
  const { t } = useLanguage();

  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold text-ink">{t("home.title")}</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted">{t("home.description")}</p>
    </div>
  );
}
