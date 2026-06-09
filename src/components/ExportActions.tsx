"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";

type ExportFormat = "json" | "markdown";

export function ExportActions({ projectId }: { projectId: string }) {
  const { t } = useLanguage();
  const [activeFormat, setActiveFormat] = useState<ExportFormat | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleExport(format: ExportFormat) {
    setActiveFormat(format);
    setMessage(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format }),
      });

      if (!response.ok) {
        setMessage(t("export.failed"));
        return;
      }

      const payload = (await response.json()) as { content?: string };

      if (typeof payload.content !== "string") {
        setMessage(t("export.failed"));
        return;
      }

      await navigator.clipboard.writeText(payload.content);
      setMessage(format === "json" ? t("export.jsonCopied") : t("export.markdownCopied"));
    } catch {
      setMessage(t("export.failed"));
    } finally {
      setActiveFormat(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <div className="flex flex-wrap gap-2">
        <ExportButton
          label={t("export.copyJson")}
          busyLabel={t("export.copying")}
          isBusy={activeFormat === "json"}
          isDisabled={activeFormat !== null}
          onClick={() => handleExport("json")}
        />
        <ExportButton
          label={t("export.copyMarkdown")}
          busyLabel={t("export.copying")}
          isBusy={activeFormat === "markdown"}
          isDisabled={activeFormat !== null}
          onClick={() => handleExport("markdown")}
        />
      </div>
      {message ? (
        <p className="text-xs text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

function ExportButton({
  label,
  busyLabel,
  isBusy,
  isDisabled,
  onClick,
}: {
  label: string;
  busyLabel: string;
  isBusy: boolean;
  isDisabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-xs font-medium text-ink hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Download aria-hidden="true" className="h-3.5 w-3.5" />
      {isBusy ? busyLabel : label}
    </button>
  );
}
