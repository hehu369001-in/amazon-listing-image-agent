"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";
import type { StoredProject } from "@/lib/projectStore";

export function ProjectHistory({ projects }: { projects: StoredProject[] }) {
  const { language, t } = useLanguage();
  const router = useRouter();
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function deleteHistoryProject(project: StoredProject) {
    if (!window.confirm(t("history.deleteConfirm"))) {
      return;
    }

    setError(null);
    setDeletingProjectId(project.id);

    try {
      const response = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
      if (!response.ok) {
        setError(t("history.deleteError"));
        return;
      }
      router.refresh();
    } catch {
      setError(t("history.deleteError"));
    } finally {
      setDeletingProjectId(null);
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">{t("history.title")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">{t("history.description")}</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-md border border-danger bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {projects.length === 0 ? (
        <section className="rounded-lg border border-line bg-white p-6">
          <h2 className="text-base font-semibold text-ink">{t("history.emptyTitle")}</h2>
          <p className="mt-2 text-sm text-muted">{t("history.emptyDescription")}</p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-line bg-white">
          <div className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem_11rem_5rem] gap-4 border-b border-line px-4 py-3 text-xs font-semibold uppercase text-muted md:grid">
            <span>{t("history.product")}</span>
            <span>{t("history.category")}</span>
            <span>{t("history.marketplace")}</span>
            <span>{t("history.created")}</span>
            <span>{t("history.actions")}</span>
          </div>
          <div className="divide-y divide-line">
            {projects.map((project) => (
              <div
                key={project.id}
                className="grid gap-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1fr)_9rem_8rem_11rem_5rem] md:gap-4"
              >
                <Link
                  href={`/projects/${project.id}`}
                  className="min-w-0 break-words font-medium text-accent hover:text-teal-800"
                >
                  {project.product_name}
                </Link>
                <span className="break-words text-muted">{project.product_category}</span>
                <span className="break-words text-muted">{project.target_marketplace}</span>
                <time dateTime={project.created_at} className="break-words text-muted">
                  {formatDate(project.created_at, language)}
                </time>
                <button
                  type="button"
                  onClick={() => void deleteHistoryProject(project)}
                  disabled={deletingProjectId === project.id}
                  aria-label={`${t("history.delete")} ${project.product_name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded border border-line text-muted hover:border-danger hover:bg-red-50 hover:text-danger disabled:cursor-not-allowed disabled:opacity-60"
                  title={t("history.delete")}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function formatDate(value: string, language: "en" | "zh"): string {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
