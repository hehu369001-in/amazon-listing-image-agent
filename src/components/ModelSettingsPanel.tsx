"use client";

import { WandSparkles } from "lucide-react";
import { useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";
import type { GeneratedImageRecord, ImageGenerationSettings, ImageProviderId } from "@/lib/schemas";

const providerOptions: Array<{ id: ImageProviderId; label: string; defaultModel: string }> = [
  { id: "openai", label: "OpenAI Images API", defaultModel: "gpt-image-2" },
  { id: "google", label: "Google Gemini / Imagen", defaultModel: "gemini-2.5-flash-image" },
  { id: "alibaba", label: "Alibaba Tongyi Wanxiang / Bailian", defaultModel: "wan2.6-image" },
  { id: "custom_openai_compatible", label: "Custom OpenAI-Compatible", defaultModel: "" },
];

type ModelSettingsPanelProps = {
  projectId: string;
  imageNumbers: number[];
  selectedImageNumber?: number;
  onGenerationComplete: (records: GeneratedImageRecord[]) => void;
};

export function ModelSettingsPanel({
  projectId,
  imageNumbers,
  selectedImageNumber,
  onGenerationComplete,
}: ModelSettingsPanelProps) {
  const { t } = useLanguage();
  const [apiKey, setApiKey] = useState("");
  const [settings, setSettings] = useState<ImageGenerationSettings>({
    provider: "openai",
    model: "gpt-image-2",
    size: "1024x1024",
    quality: "standard",
    output_format: "png",
    concurrency: 1,
    retry_count: 0,
    reference_image_mode: "key_images",
  });
  const [status, setStatus] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const requiresBaseUrl = settings.provider === "custom_openai_compatible";
  const canGenerate = apiKey.trim().length > 0 && settings.model.trim().length > 0 && (!requiresBaseUrl || Boolean(settings.custom_base_url));

  function updateSettings(patch: Partial<ImageGenerationSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function handleProviderChange(provider: ImageProviderId) {
    const option = providerOptions.find((candidate) => candidate.id === provider);
    setSettings((current) => ({
      ...current,
      provider,
      model: option?.defaultModel ?? "",
      custom_base_url: provider === "custom_openai_compatible" ? current.custom_base_url : undefined,
    }));
    setStatus(null);
  }

  async function testConnection() {
    await postGeneration("/test-connection", {});
  }

  async function generateTestImage() {
    const image_number = selectedImageNumber ?? imageNumbers[0];
    await postGeneration("/test-image", { image_number });
  }

  async function generateSuite() {
    await postGeneration("/suite", {});
  }

  async function postGeneration(path: string, extra: { image_number?: number }) {
    setIsBusy(true);
    setStatus(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/generation${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          image_number: extra.image_number,
          settings,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
        generations?: GeneratedImageRecord[];
      } | null;

      if (!response.ok) {
        setStatus(payload?.error ?? t("modelSettings.requestFailed"));
        return;
      }

      if (payload?.generations) {
        onGenerationComplete(payload.generations);
        setStatus(
          `${t("modelSettings.savedPrefix")} ${payload.generations.length} ${
            payload.generations.length === 1 ? t("modelSettings.savedSingular") : t("modelSettings.savedPlural")
          }`,
        );
        return;
      }

      setStatus(payload?.message ?? t("modelSettings.connectionValid"));
    } catch {
      setStatus(t("modelSettings.requestFailed"));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{t("modelSettings.title")}</h2>
          <p className="mt-1 text-sm text-muted">{t("modelSettings.description")}</p>
        </div>
        <WandSparkles aria-hidden="true" className="h-5 w-5 text-accent" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t("modelSettings.provider")}>
          <select
            aria-label={t("modelSettings.provider")}
            value={settings.provider}
            onChange={(event) => handleProviderChange(event.target.value as ImageProviderId)}
            className={inputClassName}
          >
            {providerOptions.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("modelSettings.model")}>
          <input
            aria-label={t("modelSettings.model")}
            value={settings.model}
            onChange={(event) => updateSettings({ model: event.target.value })}
            className={inputClassName}
            placeholder={settings.provider === "custom_openai_compatible" ? t("modelSettings.enterModelName") : undefined}
          />
        </Field>

        <Field label={t("modelSettings.apiKey")}>
          <input
            aria-label={t("modelSettings.apiKey")}
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            className={inputClassName}
            placeholder={t("modelSettings.sessionOnly")}
          />
        </Field>

        {requiresBaseUrl ? (
          <Field label={t("modelSettings.apiBaseUrl")}>
            <input
              aria-label={t("modelSettings.apiBaseUrl")}
              value={settings.custom_base_url ?? ""}
              onChange={(event) => updateSettings({ custom_base_url: event.target.value })}
              className={inputClassName}
              placeholder="https://example.com/v1"
            />
          </Field>
        ) : null}

        <Field label={t("modelSettings.size")}>
          <select
            value={settings.size}
            onChange={(event) => updateSettings({ size: event.target.value })}
            className={inputClassName}
          >
            <option value="1024x1024">1024x1024</option>
            <option value="1024x1536">1024x1536</option>
            <option value="1536x1024">1536x1024</option>
          </select>
        </Field>

        <Field label={t("modelSettings.referenceImages")}>
          <select
            value={settings.reference_image_mode}
            onChange={(event) =>
              updateSettings({ reference_image_mode: event.target.value as ImageGenerationSettings["reference_image_mode"] })
            }
            className={inputClassName}
          >
            <option value="key_images">{t("modelSettings.keyImagesOnly")}</option>
            <option value="all_images">{t("modelSettings.allImages")}</option>
            <option value="none">{t("modelSettings.noReferenceImages")}</option>
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={testConnection} disabled={!canGenerate || isBusy} className={buttonClassName}>
          {t("modelSettings.testConnection")}
        </button>
        <button type="button" onClick={generateTestImage} disabled={!canGenerate || isBusy} className={buttonClassName}>
          {t("modelSettings.generateTestImage")}
        </button>
        <button type="button" onClick={generateSuite} disabled={!canGenerate || isBusy} className={buttonClassName}>
          {t("modelSettings.generateSuite")}
        </button>
      </div>

      {status ? <p className="text-sm text-muted" role="status">{status}</p> : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="text-xs font-semibold uppercase text-muted">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

const inputClassName =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";
const buttonClassName =
  "inline-flex items-center rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50";
