"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { CopyButton } from "@/components/CopyButton";
import { ExportActions } from "@/components/ExportActions";
import { GenerationResults } from "@/components/GenerationResults";
import { useLanguage } from "@/components/LanguageProvider";
import { ModelSettingsPanel } from "@/components/ModelSettingsPanel";
import { RiskBadge } from "@/components/RiskBadge";
import { ProductReferenceGallery } from "@/components/ProductReferenceGallery";
import type { StoredProject } from "@/lib/projectStore";
import type { GeneratedImageRecord } from "@/lib/schemas";

export function ResultSummary({ project }: { project: StoredProject }) {
  const factSheet = project.output.product_fact_sheet;
  const { language, t } = useLanguage();
  const [generations, setGenerations] = useState<GeneratedImageRecord[]>([]);

  const refreshGenerations = useCallback(async () => {
    const response = await fetch(`/api/projects/${project.id}/generation`);
    if (!response.ok) {
      return;
    }
    const payload = (await response.json()) as { generations: GeneratedImageRecord[] };
    setGenerations(payload.generations);
  }, [project.id]);

  useEffect(() => {
    void refreshGenerations();
  }, [refreshGenerations]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase text-accent">{t("result.generated")}</p>
          <h1 className="mt-1 break-words text-2xl font-semibold text-ink">{project.product_name}</h1>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <div>
              <dt className="sr-only">{t("result.category")}</dt>
              <dd>{project.product_category}</dd>
            </div>
            <div>
              <dt className="sr-only">{t("result.marketplace")}</dt>
              <dd>{project.target_marketplace}</dd>
            </div>
            <div>
              <dt className="sr-only">{t("result.created")}</dt>
              <dd>{formatDate(project.created_at, language)}</dd>
            </div>
          </dl>
        </div>
        <ExportActions projectId={project.id} />
      </header>

      <ProductReferenceGallery assetIds={project.input.reference_info.reference_asset_ids} />

      <ModelSettingsPanel
        projectId={project.id}
        imageNumbers={project.output.image_plan.map((image) => image.image_number)}
        onGenerationComplete={() => void refreshGenerations()}
      />

      <GenerationResults generations={generations} onRefresh={() => void refreshGenerations()} />

      <section className="space-y-3">
        <SectionHeading title={t("result.factSheet")} />
        <div className="rounded-lg border border-line bg-white p-4">
          <p className="break-words text-sm font-medium text-ink">{factSheet.product_identity}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FactList title={t("result.mustKeep")} values={factSheet.must_keep} />
            <FactList title={t("result.mustNotGenerate")} values={factSheet.must_not_generate} />
            <FactList title={t("result.allowedScenes")} values={factSheet.allowed_scenes} />
            <FactList title={t("result.riskyScenes")} values={factSheet.risky_scenes} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading title={t("result.ranking")} />
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <ol className="divide-y divide-line">
            {project.output.selling_point_ranking.map((item) => (
              <li key={`${item.rank}-${item.selling_point}`} className="grid gap-2 px-4 py-3 md:grid-cols-[4rem_1fr_10rem]">
                <span className="text-sm font-semibold text-accent">#{item.rank}</span>
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-ink">{item.selling_point}</p>
                  <p className="mt-1 break-words text-xs text-muted">{item.reason}</p>
                </div>
                <span className="break-words text-xs font-medium text-muted md:text-right">
                  {item.recommended_image_position}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading title={t("result.imagePlan")} />
        <div className="grid gap-4">
          {project.output.image_plan.map((image) => (
            <article key={image.image_number} className="rounded-lg border border-line bg-white p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words text-base font-semibold text-ink">
                      {t("result.image")} {image.image_number}: {image.image_type}
                    </h3>
                    <RiskBadge risk={image.compliance_risk} />
                  </div>
                  <p className="mt-2 break-words text-sm text-muted">{image.image_goal}</p>
                </div>
                <Link
                  href={`/projects/${project.id}/prompts/${image.image_number}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                >
                  {t("result.reviewPrompt")}
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>

              <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                <SummaryField label={t("result.mainSellingPoint")} value={image.main_selling_point} />
                <SummaryField label={t("result.headline")} value={image.headline_text} />
                <SummaryField label={t("result.subtext")} value={image.sub_text} />
                <SummaryField label={t("result.composition")} value={image.composition} />
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                <CopyButton value={image.prompt} label={t("copy.prompt")} />
                <CopyButton value={image.negative_prompt} label={t("copy.negative")} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="text-lg font-semibold text-ink">{title}</h2>;
}

function FactList({ title, values }: { title: string; values: string[] }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-2 space-y-1.5 text-sm text-muted">
        {values.map((value) => (
          <li key={value} className="break-words">
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase text-muted">{label}</dt>
      <dd className="mt-1 break-words text-ink">{value}</dd>
    </div>
  );
}

function formatDate(value: string, language: "en" | "zh"): string {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
