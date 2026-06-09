"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";

type CopyButtonProps = {
  value: string;
  label?: string;
};

export function CopyButton({ value, label }: CopyButtonProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = window.setTimeout(() => setCopied(false), 1200);

    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setFailed(false);
      setCopied(true);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  }

  const Icon = copied ? Check : Copy;

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
      aria-live="polite"
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {failed ? t("copy.failed") : copied ? t("copy.copied") : label ?? t("copy.default")}
    </button>
  );
}
