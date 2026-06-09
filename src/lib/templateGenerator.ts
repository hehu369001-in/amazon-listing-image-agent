import {
  type ImagePlanItem,
  type ProductFactSheet,
  type ProductInput,
  type PromptPackage,
  productInputSchema,
  promptPackageSchema,
} from "@/lib/schemas";
import { defaultImagePlanTemplate, getCategoryTemplate } from "@/lib/categoryTemplates";
import { scoreComplianceRisk } from "@/lib/riskRules";

type ParsedProductInput = ReturnType<typeof productInputSchema.parse>;

export function generatePromptPackage(rawInput: ProductInput): PromptPackage {
  const input = productInputSchema.parse(rawInput);
  const factSheet = buildFactSheet(input);
  const categoryTemplate = getCategoryTemplate(input.product_basic_info.product_category);
  const imageCount = input.image_requirement.image_count;

  const sellingPointRanking = input.selling_points.core_selling_points.map((sellingPoint, index) => ({
    rank: index + 1,
    selling_point: sellingPoint,
    reason: `Input-order priority for ${input.product_basic_info.product_name}.`,
    recommended_image_position: `Image ${index + 1}`,
  }));

  const imagePlan: ImagePlanItem[] = Array.from({ length: imageCount }, (_, index) => {
    const defaultPlan = defaultImagePlanTemplate[index % defaultImagePlanTemplate.length];
    const imageType = categoryTemplate.default_7_image_structure[index] ?? defaultPlan.image_type;
    const sellingPoint = input.selling_points.core_selling_points[index % input.selling_points.core_selling_points.length];
    const scene = categoryTemplate.common_scenes[index % categoryTemplate.common_scenes.length];
    const risk = scoreComplianceRisk([
      sellingPoint,
      toHeadline(sellingPoint),
      buildSubText(input, sellingPoint),
      ...input.selling_points.claims_to_avoid,
    ]);

    return {
      image_number: index + 1,
      image_type: imageType,
      image_goal: defaultPlan.goal,
      main_selling_point: sellingPoint,
      composition: buildComposition(input, index + 1, scene),
      headline_text: toHeadline(sellingPoint),
      sub_text: buildSubText(input, sellingPoint),
      prompt: buildPrompt(input, factSheet, index + 1, imageType, defaultPlan.goal, sellingPoint, scene),
      negative_prompt: buildNegativePrompt(factSheet, input.selling_points.claims_to_avoid),
      compliance_risk: risk.level,
      risk_notes: risk.notes,
      operator_review_checklist: [
        "Confirm the product shape, quantity, and visible facts match the fact sheet.",
        "Confirm no restricted claims, certifications, or third-party logos are shown.",
        "Confirm all text is readable and suitable for the target marketplace.",
      ],
    };
  });

  const output: PromptPackage = {
    product_fact_sheet: factSheet,
    selling_point_ranking: sellingPointRanking,
    image_plan: imagePlan,
    export_options: [
      "Copy full prompt package",
      "Export Markdown report",
      "Export JSON",
      "Export CSV for team workflow",
    ],
  };

  return promptPackageSchema.parse(output);
}

function buildFactSheet(input: ParsedProductInput): ProductFactSheet {
  const { product_basic_info: basicInfo, product_specification: specification, selling_points: sellingPoints } = input;
  const categoryTemplate = getCategoryTemplate(basicInfo.product_category);

  const material = missingIfEmpty(specification.material);
  const size = missingIfEmpty(specification.size);
  const color = missingIfEmpty(specification.color);
  const packageIncludes = specification.package_includes.length > 0 ? specification.package_includes.join(", ") : "missing";

  return {
    product_identity: [
      `Product: ${basicInfo.product_name}`,
      `Category: ${basicInfo.product_category}`,
      `Marketplace: ${basicInfo.target_marketplace}`,
      `Target customer: ${missingIfEmpty(basicInfo.target_customer)}`,
    ].join(" | "),
    must_keep: [
      `Product name: ${basicInfo.product_name}`,
      `Material: ${material}`,
      `Size: ${size}`,
      `Color: ${color}`,
      `Package includes: ${packageIncludes}`,
      ...sellingPoints.core_selling_points.map((point) => `Selling point: ${point}`),
    ],
    must_not_generate: [
      "Do not invent missing optional facts.",
      "Do not add unlisted accessories, logos, or certifications.",
      ...sellingPoints.claims_to_avoid.map((claim) => `Avoid claim: ${claim}`),
      ...categoryTemplate.risk_controls,
    ],
    allowed_scenes: categoryTemplate.common_scenes,
    risky_scenes: [
      "Open flame stress test",
      "Certification badge close-up",
      "Competitor brand comparison",
      ...categoryTemplate.risk_controls,
    ],
  };
}

function buildComposition(input: ParsedProductInput, imageNumber: number, scene: string): string {
  return [
    `Image ${imageNumber} secondary-image layout in ${scene}.`,
    `Use ${input.image_requirement.visual_style}.`,
    `Frame the product clearly for ${input.image_requirement.image_usage.join(", ")}.`,
  ].join(" ");
}

function buildSubText(input: ParsedProductInput, sellingPoint: string): string {
  const size = missingIfEmpty(input.product_specification.size);
  const packageIncludes =
    input.product_specification.package_includes.length > 0 ? input.product_specification.package_includes.join(", ") : "missing";

  return `Support ${sellingPoint} with visible product facts. Size: ${size}. Package includes: ${packageIncludes}.`;
}

function buildPrompt(
  input: ParsedProductInput,
  factSheet: ProductFactSheet,
  imageNumber: number,
  imageType: string,
  imageGoal: string,
  sellingPoint: string,
  scene: string,
): string {
  return [
    `Create Amazon secondary image ${imageNumber} for ${input.product_basic_info.product_name}.`,
    `Image type: ${imageType}.`,
    `Image goal: ${imageGoal}.`,
    `Scene: ${scene}.`,
    `Main selling point: ${sellingPoint}.`,
    `Product constraints: ${factSheet.must_keep.join("; ")}.`,
    `Guardrails: ${factSheet.must_not_generate.join("; ")}.`,
    `Use clean Amazon-ready composition with realistic lighting and readable English text.`,
    buildReferenceImageInstruction(input.reference_info.reference_asset_ids),
  ].join(" ");
}

function buildReferenceImageInstruction(referenceAssetIds: string[]): string {
  if (referenceAssetIds.length === 0) {
    return [
      "REFERENCE IMAGE NOTE:",
      "No product reference images were attached.",
      "Review the generated product appearance carefully before use.",
    ].join(" ");
  }

  return [
    "REFERENCE IMAGE REQUIREMENT:",
    "Use all attached product reference images as the source of truth.",
    "Preserve the exact product silhouette, proportions, colors, materials, component count, component positions, handle segmentation, accessory appearance, and package contents.",
    "Do not redesign, simplify, replace, or invent product details.",
    "Only change the scene, camera angle, lighting, and infographic layout required for this image.",
  ].join(" ");
}

function buildNegativePrompt(factSheet: ProductFactSheet, claimsToAvoid: string[]): string {
  const avoidList = Array.from(new Set([...factSheet.must_not_generate, ...claimsToAvoid]));

  return `Avoid: ${avoidList.join("; ")}. No unsupported badges, no competitor logos, no extra accessories, no unsafe usage.`;
}

function missingIfEmpty(value?: string): string {
  return value && value.trim().length > 0 ? value.trim() : "missing";
}

function toHeadline(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1))
    .join(" ");
}
