import type { ReferenceImageMode } from "@/lib/schemas";

const KEY_IMAGE_NUMBERS = new Set([1, 3, 4, 5]);

export function getReferenceAssetIdsForImage({
  imageNumber,
  mode,
  referenceAssetIds,
}: {
  imageNumber: number;
  mode: ReferenceImageMode;
  referenceAssetIds: string[];
}): string[] {
  if (mode === "none") {
    return [];
  }

  if (mode === "all_images") {
    return referenceAssetIds;
  }

  return KEY_IMAGE_NUMBERS.has(imageNumber) ? referenceAssetIds : [];
}
