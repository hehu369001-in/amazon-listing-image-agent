"use client";

import { useLanguage } from "@/components/LanguageProvider";
import type { ComplianceRisk } from "@/lib/schemas";

type RiskBadgeProps = {
  risk: ComplianceRisk;
};

const riskClassNames: Record<ComplianceRisk, string> = {
  Low: "border-accent/25 bg-teal-50 text-accent",
  Medium: "border-warning/30 bg-amber-50 text-warning",
  High: "border-danger/30 bg-red-50 text-danger",
};

export function RiskBadge({ risk }: RiskBadgeProps) {
  const { t } = useLanguage();
  const labels = {
    Low: t("risk.low"),
    Medium: t("risk.medium"),
    High: t("risk.high"),
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${riskClassNames[risk]}`}
    >
      {labels[risk]}
    </span>
  );
}
