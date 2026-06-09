"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { CopyButton } from "@/components/CopyButton";
import { GenerationResults } from "@/components/GenerationResults";
import { useLanguage } from "@/components/LanguageProvider";
import { ModelSettingsPanel } from "@/components/ModelSettingsPanel";
import { RiskBadge } from "@/components/RiskBadge";
import { ProductReferenceGallery } from "@/components/ProductReferenceGallery";
import type { StoredProject } from "@/lib/projectStore";
import type { GeneratedImageRecord, ImagePlanItem } from "@/lib/schemas";

export function PromptDetail({ project, image }: { project: StoredProject; image: ImagePlanItem }) {
  const { t } = useLanguage();
  const [generations, setGenerations] = useState<GeneratedImageRecord[]>([]);

  const refreshGenerations = useCallback(async () => {
    const response = await fetch(`/api/projects/${project.id}/generation`);
    if (!response.ok) {
      return;
    }
    const payload = (await response.json()) as { generations: GeneratedImageRecord[] };
    setGenerations(payload.generations.filter((record) => record.image_number === image.image_number));
  }, [project.id, image.image_number]);

  useEffect(() => {
    void refreshGenerations();
  }, [refreshGenerations]);

  return (
    <div className="space-y-6">
      <Link
        href={`/projects/${project.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-teal-800"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("prompt.back")}
      </Link>

      <header className="border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="break-words text-2xl font-semibold text-ink">
            {t("result.image")} {image.image_number}: {image.image_type}
          </h1>
          <RiskBadge risk={image.compliance_risk} />
        </div>
        <p className="mt-2 break-words text-sm text-muted">{project.product_name}</p>
      </header>

      <ProductReferenceGallery assetIds={project.input.reference_info.reference_asset_ids} />

      <ModelSettingsPanel
        projectId={project.id}
        imageNumbers={[image.image_number]}
        selectedImageNumber={image.image_number}
        onGenerationComplete={() => void refreshGenerations()}
      />

      <GenerationResults generations={generations} onRefresh={() => void refreshGenerations()} />

      <section className="grid gap-4 rounded-lg border border-line bg-white p-4 md:grid-cols-2">
        <DetailField label={t("prompt.imageGoal")} value={image.image_goal} />
        <DetailField label={t("prompt.sellingPoint")} value={image.main_selling_point} />
        <DetailField label={t("result.headline")} value={image.headline_text} />
        <DetailField label={t("prompt.subText")} value={image.sub_text} />
        <DetailField label={t("result.composition")} value={image.composition} className="md:col-span-2" />
      </section>

      <PromptPanel title={t("prompt.prompt")} value={image.prompt} copyLabel={t("copy.prompt")} />
      <PromptPanel title={t("prompt.negativePrompt")} value={image.negative_prompt} copyLabel={t("copy.negative")} />

      <section className="grid gap-4 md:grid-cols-2">
        <ReviewList title={t("prompt.riskNotes")} values={image.risk_notes} />
        <ReviewList title={t("prompt.operatorChecklist")} values={image.operator_review_checklist} />
      </section>
    </div>
  );
}

function DetailField({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className ?? ""}`}>
      <p className="text-xs font-semibold uppercase text-muted">{label}</p>
      <p className="mt-1 break-words text-sm text-ink">{value}</p>
    </div>
  );
}

function PromptPanel({
  title,
  value,
  copyLabel,
}: {
  title: string;
  value: string;
  copyLabel: string;
}) {
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <CopyButton value={value} label={copyLabel} />
      </div>
      <pre className="whitespace-pre-wrap break-words rounded-lg border border-line bg-white p-4 text-sm leading-6 text-ink">
        {value}
      </pre>
    </section>
  );
}

function ReviewList({ title, values }: { title: string; values: string[] }) {
  return (
    <section className="rounded-lg border border-line bg-white p-4">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm text-muted">
        {values.map((value) => (
          <li key={value} className="break-words">
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}
