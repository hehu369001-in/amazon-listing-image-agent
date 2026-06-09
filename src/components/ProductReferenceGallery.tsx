import { useLanguage } from "@/components/LanguageProvider";

export function ProductReferenceGallery({ assetIds }: { assetIds: string[] }) {
  const { t } = useLanguage();

  if (assetIds.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3 rounded-lg border border-line bg-white p-4">
      <div>
        <h2 className="text-lg font-semibold text-ink">{t("assets.galleryTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("assets.galleryInstruction")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {assetIds.map((assetId, index) => {
          const url = `/api/assets/${assetId}`;
          return (
            <a
              key={assetId}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="overflow-hidden rounded-md border border-line bg-panel hover:border-accent"
            >
              <img src={url} alt={`${t("assets.referenceAlt")} ${index + 1}`} className="h-40 w-full object-contain" />
              <span className="block px-3 py-2 text-xs font-medium text-accent">
                {t("assets.viewOriginal")} {index + 1}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
