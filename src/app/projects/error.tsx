"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function ProjectsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLanguage();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl items-center px-6 py-10">
      <section className="w-full rounded-lg border border-line bg-white p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-ink">{t("error.projectDataTitle")}</h1>
            <p className="mt-2 text-sm text-muted">
              {t("error.projectDataDescription")}
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              {t("error.retry")}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
