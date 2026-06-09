"use client";

import { ExternalLink, Trash2, Upload } from "lucide-react";
import { useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";

export type ProductReferenceAssetSummary = {
  id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  url: string;
};

export function ProductReferenceUploader({
  assets,
  onChange,
}: {
  assets: ProductReferenceAssetSummary[];
  onChange: (assets: ProductReferenceAssetSummary[]) => void;
}) {
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const isFull = assets.length >= 3;

  async function uploadFiles(files: FileList | File[]) {
    setError(null);
    setIsUploading(true);
    let nextAssets = assets;

    try {
      for (const file of Array.from(files).slice(0, 3 - assets.length)) {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/assets", { method: "POST", body: formData });
        const payload = (await response.json().catch(() => null)) as
          | { asset?: ProductReferenceAssetSummary; error?: string }
          | null;

        if (!response.ok || !payload?.asset) {
          throw new Error(payload?.error ?? t("assets.uploadError"));
        }

        nextAssets = [...nextAssets, payload.asset];
        onChange(nextAssets);
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t("assets.uploadError"));
    } finally {
      setIsUploading(false);
    }
  }

  async function deleteAsset(asset: ProductReferenceAssetSummary) {
    setError(null);
    const response = await fetch(`/api/assets/${asset.id}`, { method: "DELETE" });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? t("assets.deleteError"));
      return;
    }
    onChange(assets.filter((item) => item.id !== asset.id));
  }

  return (
    <div className="space-y-3">
      <label
        className={`flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-line bg-panel px-4 py-4 text-center ${
          isFull ? "cursor-not-allowed opacity-60" : "hover:border-accent"
        }`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!isFull) {
            void uploadFiles(event.dataTransfer.files);
          }
        }}
      >
        <Upload aria-hidden="true" className="h-5 w-5 text-accent" />
        <span className="mt-2 text-sm font-medium text-ink">
          {isUploading ? t("assets.uploading") : t("assets.selectOrDrag")}
        </span>
        <span className="mt-1 text-xs text-muted">{t("assets.constraints")}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={isFull || isUploading}
          aria-label={t("assets.selectLabel")}
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) {
              void uploadFiles(event.target.files);
            }
            event.target.value = "";
          }}
        />
      </label>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      {assets.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-3">
          {assets.map((asset) => (
            <li key={asset.id} className="overflow-hidden rounded-md border border-line bg-white">
              {/* The local asset route returns the original image bytes. */}
              <img src={asset.url} alt={asset.original_name} className="h-28 w-full object-contain bg-panel" />
              <div className="space-y-2 p-3">
                <div>
                  <p className="truncate text-xs font-medium text-ink" title={asset.original_name}>
                    {asset.original_name}
                  </p>
                  <p className="mt-1 text-xs text-muted">{formatBytes(asset.size_bytes)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent"
                  >
                    {t("assets.viewOriginal")}
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    aria-label={`${t("assets.delete")} ${asset.original_name}`}
                    onClick={() => void deleteAsset(asset)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-danger"
                  >
                    <Trash2 aria-hidden="true" className="h-3 w-3" />
                    {t("assets.delete")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function formatBytes(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  return `${(sizeBytes / 1024 / 1024).toFixed(2)} MB`;
}
