import { z } from "zod";

export const productCategorySchema = z.enum([
  "Kitchen Gadget",
  "BBQ & Outdoor Cooking",
  "Home Storage",
  "Cleaning Tools",
  "Lighting",
  "Holiday Decor",
  "Pet Supplies",
  "DIY Tools",
  "Outdoor Gear",
  "Other",
]);

export const marketplaceSchema = z.enum([
  "Amazon US",
  "Amazon UK",
  "Amazon CA",
  "Amazon DE",
  "Amazon FR",
  "Amazon IT",
  "Amazon ES",
]);

const stringListSchema = z.array(z.string().trim().min(1)).default([]);
const nonEmptyStringSchema = z.string().trim().min(1);
const nonEmptyStringArraySchema = z.array(nonEmptyStringSchema).min(1);

export const projectStatusSchema = z.enum(["draft", "generated", "reviewed", "exported"]);
export const assetStatusSchema = z.enum(["temporary", "attached"]);
export const assetMimeTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp"]);
export const assetMetadataSchema = z.object({
  id: nonEmptyStringSchema,
  original_name: nonEmptyStringSchema,
  stored_name: nonEmptyStringSchema,
  mime_type: assetMimeTypeSchema,
  size_bytes: z.number().int().nonnegative(),
  status: assetStatusSchema,
  project_id: nonEmptyStringSchema.optional(),
  created_at: nonEmptyStringSchema,
  updated_at: nonEmptyStringSchema,
});

export const productInputSchema = z.object({
  product_basic_info: z.object({
    product_name: z.string().trim().min(1, "Product name is required"),
    product_category: productCategorySchema,
    target_marketplace: marketplaceSchema.default("Amazon US"),
    target_price: z.string().trim().optional(),
    target_customer: z.string().trim().optional(),
  }),
  product_specification: z
    .object({
      size: z.string().trim().optional(),
      weight: z.string().trim().optional(),
      material: z.string().trim().optional(),
      color: z.string().trim().optional(),
      package_includes: stringListSchema,
    })
    .default({}),
  selling_points: z.object({
    core_selling_points: z.array(z.string().trim().min(1)).min(1, "At least one selling point is required"),
    pain_points_to_solve: stringListSchema,
    claims_to_avoid: stringListSchema,
  }),
  image_requirement: z
    .object({
      image_count: z.number().int().min(1).max(12).default(7),
      image_usage: z
        .array(z.enum(["Amazon Secondary Images", "A+ Content", "Sponsored Brand Ad", "TikTok Product Creative"]))
        .min(1)
        .default(["Amazon Secondary Images"]),
      visual_style: z
        .enum([
          "Premium Amazon Listing Style",
          "Clean Infographic Style",
          "Realistic Lifestyle Photography",
          "TikTok Viral Style",
          "Minimalist Product Detail Style",
        ])
        .default("Premium Amazon Listing Style"),
      language: z.enum(["English", "English + Chinese"]).default("English"),
    })
    .default({}),
  reference_info: z
    .object({
      competitor_asins: stringListSchema,
      competitor_notes: z.string().trim().optional(),
      reference_asset_ids: z.array(nonEmptyStringSchema).max(3).default([]),
    })
    .default({}),
});

export const productFactSheetSchema = z.object({
  product_identity: nonEmptyStringSchema,
  must_keep: nonEmptyStringArraySchema,
  must_not_generate: nonEmptyStringArraySchema,
  allowed_scenes: nonEmptyStringArraySchema,
  risky_scenes: nonEmptyStringArraySchema,
});

export const imagePlanItemSchema = z.object({
  image_number: z.number().int(),
  image_type: nonEmptyStringSchema,
  image_goal: nonEmptyStringSchema,
  main_selling_point: nonEmptyStringSchema,
  composition: nonEmptyStringSchema,
  headline_text: nonEmptyStringSchema,
  sub_text: nonEmptyStringSchema,
  prompt: nonEmptyStringSchema,
  negative_prompt: nonEmptyStringSchema,
  compliance_risk: z.enum(["Low", "Medium", "High"]),
  risk_notes: nonEmptyStringArraySchema,
  operator_review_checklist: nonEmptyStringArraySchema,
});

export const promptPackageSchema = z.object({
  product_fact_sheet: productFactSheetSchema,
  selling_point_ranking: z.array(
    z.object({
      rank: z.number().int(),
      selling_point: nonEmptyStringSchema,
      reason: nonEmptyStringSchema,
      recommended_image_position: nonEmptyStringSchema,
    }),
  ).min(1),
  image_plan: z.array(imagePlanItemSchema).min(1),
  export_options: nonEmptyStringArraySchema,
});

export const storedProjectSchema = z.object({
  id: nonEmptyStringSchema,
  product_name: nonEmptyStringSchema,
  product_category: productCategorySchema,
  target_marketplace: marketplaceSchema,
  status: projectStatusSchema,
  input: productInputSchema,
  output: promptPackageSchema,
  created_at: nonEmptyStringSchema,
  updated_at: nonEmptyStringSchema,
});

export const imageProviderIdSchema = z.enum([
  "openai",
  "google",
  "alibaba",
  "custom_openai_compatible",
]);

export const referenceImageModeSchema = z.enum(["key_images", "all_images", "none"]);

export const imageGenerationQualitySchema = z.enum(["standard", "high", "fast"]);
export const imageGenerationOutputFormatSchema = z.enum(["png", "jpeg", "webp"]);
export const generatedImageStatusSchema = z.enum(["queued", "running", "succeeded", "failed"]);

export const imageGenerationSettingsSchema = z
  .object({
    provider: imageProviderIdSchema,
    model: nonEmptyStringSchema,
    custom_provider_label: z.string().trim().optional(),
    custom_base_url: z.string().trim().url().optional(),
    size: nonEmptyStringSchema,
    quality: imageGenerationQualitySchema,
    output_format: imageGenerationOutputFormatSchema,
    concurrency: z.number().int().min(1).max(4),
    retry_count: z.number().int().min(0).max(3),
    reference_image_mode: referenceImageModeSchema,
  })
  .superRefine((settings, context) => {
    if (settings.provider === "custom_openai_compatible" && !settings.custom_base_url) {
      context.addIssue({
        code: "custom",
        path: ["custom_base_url"],
        message: "Custom OpenAI-compatible providers require a base URL.",
      });
    }
  });

export const imageGenerationRequestSchema = z.object({
  api_key: nonEmptyStringSchema,
  image_number: z.number().int().min(1).max(12).optional(),
  settings: imageGenerationSettingsSchema,
});

export const generatedImageRecordSchema = z.object({
  id: nonEmptyStringSchema,
  project_id: nonEmptyStringSchema,
  image_number: z.number().int().min(1).max(12),
  provider: imageProviderIdSchema,
  model: nonEmptyStringSchema,
  status: generatedImageStatusSchema,
  prompt_snapshot: nonEmptyStringSchema,
  negative_prompt_snapshot: nonEmptyStringSchema,
  request_summary: z.object({
    size: nonEmptyStringSchema,
    quality: nonEmptyStringSchema,
    output_format: imageGenerationOutputFormatSchema,
    used_reference_asset_ids: z.array(nonEmptyStringSchema),
  }),
  output_asset_id: nonEmptyStringSchema.optional(),
  error_message: z.string().trim().optional(),
  created_at: nonEmptyStringSchema,
  updated_at: nonEmptyStringSchema,
});

export type ProductCategory = z.infer<typeof productCategorySchema>;
export type AssetMetadata = z.infer<typeof assetMetadataSchema>;
export type AssetMimeType = z.infer<typeof assetMimeTypeSchema>;
export type ProjectStatus = z.infer<typeof projectStatusSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductFactSheet = z.infer<typeof productFactSheetSchema>;
export type PromptPackage = z.infer<typeof promptPackageSchema>;
export type ImagePlanItem = z.infer<typeof imagePlanItemSchema>;
export type ComplianceRisk = ImagePlanItem["compliance_risk"];
export type StoredProjectRecord = z.infer<typeof storedProjectSchema>;
export type ImageProviderId = z.infer<typeof imageProviderIdSchema>;
export type ReferenceImageMode = z.infer<typeof referenceImageModeSchema>;
export type ImageGenerationSettings = z.infer<typeof imageGenerationSettingsSchema>;
export type ImageGenerationRequest = z.infer<typeof imageGenerationRequestSchema>;
export type GeneratedImageStatus = z.infer<typeof generatedImageStatusSchema>;
export type GeneratedImageRecord = z.infer<typeof generatedImageRecordSchema>;
