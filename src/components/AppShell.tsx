"use client";

import { ClipboardList, History, Sparkles } from "lucide-react";
import Link from "next/link";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-panel text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold">
            <Sparkles aria-hidden="true" className="h-5 w-5 text-accent" />
            <span className="truncate">Amazon Image Prompt Agent</span>
          </Link>

          <nav aria-label={t("nav.primary")} className="flex flex-wrap items-center justify-end gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              <ClipboardList aria-hidden="true" className="h-4 w-4" />
              {t("nav.newProject")}
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              <History aria-hidden="true" className="h-4 w-4" />
              {t("nav.history")}
            </Link>
            <LanguageSwitcher />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
