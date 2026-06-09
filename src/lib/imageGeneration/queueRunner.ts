import { randomUUID } from "node:crypto";

import { createAsset, getAsset } from "@/lib/assetStore";
import { appendGeneratedImageRecord } from "@/lib/generationStore";
import { getReferenceAssetIdsForImage } from "@/lib/imageGeneration/referenceStrategy";
import type { ImageGenerationProvider } from "@/lib/imageGeneration/providers";
import type {
  GeneratedImageRecord,
  ImageGenerationSettings,
  ImagePlanItem,
  ReferenceImageMode,
  StoredProjectRecord,
} from "@/lib/schemas";

export async function runImageGenerationSuite({
  project,
  imageNumbers,
  apiKey,
  settings,
  provider,
}: {
  project: StoredProjectRecord;
  imageNumbers?: number[];
  apiKey: string;
  settings: ImageGenerationSettings;
  provider: ImageGenerationProvider;
}): Promise<GeneratedImageRecord[]> {
  const selectedNumbers = new Set(imageNumbers ?? project.output.image_plan.map((image) => image.image_number));
  const images = project.output.image_plan.filter((image) => selectedNumbers.has(image.image_number));
  const results: GeneratedImageRecord[] = [];

  for (const image of images) {
    const record = await runSingleImage({ project, image, apiKey, settings, provider });
    results.push(record);
  }

  return results;
}

async function runSingleImage({
  project,
  image,
  apiKey,
  settings,
  provider,
}: {
  project: StoredProjectRecord;
  image: ImagePlanItem;
  apiKey: string;
  settings: ImageGenerationSettings;
  provider: ImageGenerationProvider;
}): Promise<GeneratedImageRecord> {
  const now = new Date().toISOString();
  const usedReferenceAssetIds = selectReferenceAssetIds({
    providerId: provider.id,
    imageNumber: image.image_number,
    mode: settings.reference_image_mode,
    referenceAssetIds: project.input.reference_info.reference_asset_ids,
  });

  try {
    const referenceAssets = await Promise.all(
      usedReferenceAssetIds.map(async (assetId) => {
        const asset = await getAsset(assetId);
        if (!asset) {
          throw new Error("Reference image was not found.");
        }
        return {
          id: asset.metadata.id,
          mime_type: asset.metadata.mime_type,
          bytes: asset.bytes,
        };
      }),
    );

    const output = await callWithRetries(settings.retry_count, () =>
      provider.generateImage({
        api_key: apiKey,
        model: settings.model,
        prompt: image.prompt,
        negative_prompt: image.negative_prompt,
        size: settings.size,
        quality: settings.quality,
        output_format: settings.output_format,
        reference_assets: referenceAssets,
        custom_base_url: settings.custom_base_url,
      }),
    );
    const outputAsset = await createAsset({
      original_name: `${project.product_name}-image-${image.image_number}.${settings.output_format}`,
      mime_type: output.mime_type,
      bytes: Buffer.from(output.bytes),
    });

    const record = buildRecord({
      project,
      image,
      settings,
      status: "succeeded",
      usedReferenceAssetIds,
      outputAssetId: outputAsset.id,
      now,
    });
    await appendGeneratedImageRecord(record);
    return record;
  } catch (error) {
    const record = buildRecord({
      project,
      image,
      settings,
      status: "failed",
      usedReferenceAssetIds,
      errorMessage: error instanceof Error ? error.message : "Image generation failed.",
      now,
    });
    await appendGeneratedImageRecord(record);
    return record;
  }
}

async function callWithRetries<T>(retryCount: number, operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retryCount; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

function selectReferenceAssetIds({
  providerId,
  imageNumber,
  mode,
  referenceAssetIds,
}: {
  providerId: ImageGenerationProvider["id"];
  imageNumber: number;
  mode: ReferenceImageMode;
  referenceAssetIds: string[];
}): string[] {
  const selectedIds = getReferenceAssetIdsForImage({ imageNumber, mode, referenceAssetIds });
  if (selectedIds.length > 0 || providerId !== "alibaba" || mode === "none") {
    return selectedIds;
  }

  return referenceAssetIds.slice(0, 4);
}

function buildRecord({
  project,
  image,
  settings,
  status,
  usedReferenceAssetIds,
  outputAssetId,
  errorMessage,
  now,
}: {
  project: StoredProjectRecord;
  image: ImagePlanItem;
  settings: ImageGenerationSettings;
  status: "succeeded" | "failed";
  usedReferenceAssetIds: string[];
  outputAssetId?: string;
  errorMessage?: string;
  now: string;
}): GeneratedImageRecord {
  return {
    id: randomUUID(),
    project_id: project.id,
    image_number: image.image_number,
    provider: settings.provider,
    model: settings.model,
    status,
    prompt_snapshot: image.prompt,
    negative_prompt_snapshot: image.negative_prompt,
    request_summary: {
      size: settings.size,
      quality: settings.quality,
      output_format: settings.output_format,
      used_reference_asset_ids: usedReferenceAssetIds,
    },
    output_asset_id: outputAssetId,
    error_message: errorMessage,
    created_at: now,
    updated_at: now,
  };
}
