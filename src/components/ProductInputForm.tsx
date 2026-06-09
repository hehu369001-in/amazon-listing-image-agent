"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";
import {
  ProductReferenceUploader,
  type ProductReferenceAssetSummary,
} from "@/components/ProductReferenceUploader";
import { sampleProductInput } from "@/lib/sampleInput";
import { marketplaceSchema, productCategorySchema, type ProductInput } from "@/lib/schemas";

const imageUsageOptions = [
  "Amazon Secondary Images",
  "A+ Content",
  "Sponsored Brand Ad",
  "TikTok Product Creative",
] as const;

const visualStyleOptions = [
  "Premium Amazon Listing Style",
  "Clean Infographic Style",
  "Realistic Lifestyle Photography",
  "TikTok Viral Style",
  "Minimalist Product Detail Style",
] as const;

const languageOptions = ["English", "English + Chinese"] as const;

type SectionKey = keyof ProductInput;
type DraftListKey =
  | "packageIncludes"
  | "coreSellingPoints"
  | "painPoints"
  | "claimsToAvoid"
  | "competitorAsins";

export function ProductInputForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [input, setInput] = useState<ProductInput>(sampleProductInput);
  const [imageCountDraft, setImageCountDraft] = useState(String(sampleProductInput.image_requirement.image_count));
  const [listDrafts, setListDrafts] = useState<Record<DraftListKey, string>>({
    packageIncludes: listToText(sampleProductInput.product_specification.package_includes),
    coreSellingPoints: listToText(sampleProductInput.selling_points.core_selling_points),
    painPoints: listToText(sampleProductInput.selling_points.pain_points_to_solve),
    claimsToAvoid: listToText(sampleProductInput.selling_points.claims_to_avoid),
    competitorAsins: listToText(sampleProductInput.reference_info.competitor_asins),
  });
  const [referenceAssets, setReferenceAssets] = useState<ProductReferenceAssetSummary[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateSection<K extends SectionKey, F extends keyof ProductInput[K]>(
    section: K,
    field: F,
    value: ProductInput[K][F],
  ) {
    setInput((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
  }

  function updateListDraft(key: DraftListKey, value: string) {
    setListDrafts((current) => ({ ...current, [key]: value }));
  }

  function buildSubmitInput(): ProductInput {
    return {
      ...input,
      product_specification: {
        ...input.product_specification,
        package_includes: textToList(listDrafts.packageIncludes),
      },
      selling_points: {
        ...input.selling_points,
        core_selling_points: textToList(listDrafts.coreSellingPoints),
        pain_points_to_solve: textToList(listDrafts.painPoints),
        claims_to_avoid: textToList(listDrafts.claimsToAvoid),
      },
      image_requirement: {
        ...input.image_requirement,
        image_count: clampImageCount(imageCountDraft),
      },
      reference_info: {
        ...input.reference_info,
        competitor_asins: textToList(listDrafts.competitorAsins),
        reference_asset_ids: referenceAssets.map((asset) => asset.id),
      },
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSubmitInput()),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(payload?.error ?? t("form.error"));
        return;
      }

      const payload = (await response.json()) as { project_id: string };
      router.push(`/projects/${payload.project_id}`);
    } catch {
      setError(t("form.error"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const basicInfo = input.product_basic_info;
  const specification = input.product_specification;
  const imageRequirement = input.image_requirement;
  const referenceInfo = input.reference_info;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? (
        <div className="rounded-md border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </div>
      ) : null}

      <section className="rounded-lg border border-line bg-white p-5">
        <SectionHeading title={t("form.basicInfo")} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t("form.productName")}>
            <input
              value={basicInfo.product_name}
              onChange={(event) =>
                updateSection("product_basic_info", "product_name", event.target.value)
              }
              className={inputClassName}
              required
            />
          </Field>
          <Field label={t("form.productCategory")}>
            <select
              value={basicInfo.product_category}
              onChange={(event) =>
                updateSection(
                  "product_basic_info",
                  "product_category",
                  event.target.value as ProductInput["product_basic_info"]["product_category"],
                )
              }
              className={inputClassName}
            >
              {productCategorySchema.options.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("form.targetMarketplace")}>
            <select
              value={basicInfo.target_marketplace}
              onChange={(event) =>
                updateSection(
                  "product_basic_info",
                  "target_marketplace",
                  event.target.value as ProductInput["product_basic_info"]["target_marketplace"],
                )
              }
              className={inputClassName}
            >
              {marketplaceSchema.options.map((marketplace) => (
                <option key={marketplace} value={marketplace}>
                  {marketplace}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("form.targetPrice")}>
            <input
              value={basicInfo.target_price ?? ""}
              onChange={(event) =>
                updateSection("product_basic_info", "target_price", event.target.value)
              }
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.targetCustomer")} className="md:col-span-2">
            <textarea
              value={basicInfo.target_customer ?? ""}
              onChange={(event) =>
                updateSection("product_basic_info", "target_customer", event.target.value)
              }
              className={textareaClassName}
              rows={3}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <SectionHeading title={t("form.specification")} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t("form.size")}>
            <input
              value={specification.size ?? ""}
              onChange={(event) =>
                updateSection("product_specification", "size", event.target.value)
              }
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.weight")}>
            <input
              value={specification.weight ?? ""}
              onChange={(event) =>
                updateSection("product_specification", "weight", event.target.value)
              }
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.material")}>
            <input
              value={specification.material ?? ""}
              onChange={(event) =>
                updateSection("product_specification", "material", event.target.value)
              }
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.color")}>
            <input
              value={specification.color ?? ""}
              onChange={(event) =>
                updateSection("product_specification", "color", event.target.value)
              }
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.packageIncludes")} className="md:col-span-2">
            <textarea
              value={listDrafts.packageIncludes}
              onChange={(event) => updateListDraft("packageIncludes", event.target.value)}
              className={textareaClassName}
              rows={3}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <SectionHeading title={t("form.sellingPoints")} />
        <div className="grid gap-4">
          <Field label={t("form.coreSellingPoints")}>
            <textarea
              value={listDrafts.coreSellingPoints}
              onChange={(event) => updateListDraft("coreSellingPoints", event.target.value)}
              className={textareaClassName}
              rows={5}
              required
            />
          </Field>
          <Field label={t("form.painPoints")}>
            <textarea
              value={listDrafts.painPoints}
              onChange={(event) => updateListDraft("painPoints", event.target.value)}
              className={textareaClassName}
              rows={4}
            />
          </Field>
          <Field label={t("form.claimsToAvoid")}>
            <textarea
              value={listDrafts.claimsToAvoid}
              onChange={(event) => updateListDraft("claimsToAvoid", event.target.value)}
              className={textareaClassName}
              rows={3}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <SectionHeading title={t("form.imageRequirement")} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t("form.imageCount")}>
            <input
              type="number"
              min={1}
              max={12}
              value={imageCountDraft}
              onChange={(event) => setImageCountDraft(event.target.value)}
              onBlur={() => setImageCountDraft(String(clampImageCount(imageCountDraft)))}
              className={inputClassName}
            />
          </Field>
          <Field label={t("form.visualStyle")}>
            <select
              value={imageRequirement.visual_style}
              onChange={(event) =>
                updateSection(
                  "image_requirement",
                  "visual_style",
                  event.target.value as ProductInput["image_requirement"]["visual_style"],
                )
              }
              className={inputClassName}
            >
              {visualStyleOptions.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("form.outputLanguage")}>
            <select
              value={imageRequirement.language}
              onChange={(event) =>
                updateSection(
                  "image_requirement",
                  "language",
                  event.target.value as ProductInput["image_requirement"]["language"],
                )
              }
              className={inputClassName}
            >
              {languageOptions.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </Field>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink">{t("form.imageUsage")}</legend>
            <div className="grid gap-2 rounded-md border border-line bg-white px-3 py-2">
              {imageUsageOptions.map((usage) => (
                <label key={usage} className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={imageRequirement.image_usage.includes(usage)}
                    onChange={(event) => {
                      const nextUsage = event.target.checked
                        ? [...imageRequirement.image_usage, usage]
                        : imageRequirement.image_usage.filter((item) => item !== usage);
                      if (nextUsage.length > 0) {
                        updateSection("image_requirement", "image_usage", nextUsage);
                      }
                    }}
                    className="h-4 w-4 accent-accent"
                  />
                  {usage}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <SectionHeading title={t("form.referenceInfo")} />
        <div className="grid gap-4">
          <Field label={t("form.competitorAsins")}>
            <textarea
              value={listDrafts.competitorAsins}
              onChange={(event) => updateListDraft("competitorAsins", event.target.value)}
              className={textareaClassName}
              rows={3}
            />
          </Field>
          <Field label={t("form.competitorNotes")}>
            <textarea
              value={referenceInfo.competitor_notes ?? ""}
              onChange={(event) =>
                updateSection("reference_info", "competitor_notes", event.target.value)
              }
              className={textareaClassName}
              rows={4}
            />
          </Field>
          <Field label={t("form.uploadedImages")}>
            <ProductReferenceUploader assets={referenceAssets} onChange={setReferenceAssets} />
          </Field>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-w-36 items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? t("form.creating") : t("form.create")}
        </button>
      </div>
    </form>
  );
}

function listToText(values: string[]): string {
  return values.join("\n");
}

function textToList(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function clampImageCount(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 7;
  }
  return Math.min(12, Math.max(1, parsed));
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="mb-4 text-base font-semibold text-ink">{title}</h2>;
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-1.5 ${className ?? ""}`}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

const inputClassName =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15";

const textareaClassName = `${inputClassName} min-h-24 resize-y`;
