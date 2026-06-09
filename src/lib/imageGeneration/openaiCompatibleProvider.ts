import type {
  ImageGenerationProvider,
  ProviderGenerateImageInput,
  ProviderGenerateImageOutput,
} from "@/lib/imageGeneration/providers";
import type { ImageProviderId } from "@/lib/schemas";

type OpenAICompatibleProviderOptions = {
  id: ImageProviderId;
  display_name: string;
  default_base_url: string;
};

export function createOpenAICompatibleProvider(options: OpenAICompatibleProviderOptions): ImageGenerationProvider {
  return {
    id: options.id,
    display_name: options.display_name,
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg", "webp"],
    async testConnection(input) {
      if (!input.api_key.trim()) {
        return { ok: false, message: "API key is required." };
      }
      if (!input.model.trim()) {
        return { ok: false, message: "Model is required." };
      }
      return { ok: true };
    },
    async generateImage(input) {
      const response = await fetch(buildOpenAICompatibleImagesUrl(input.custom_base_url ?? options.default_base_url), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${input.api_key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildPayload(input)),
      });

      if (!response.ok) {
        throw new Error(`Provider request failed: ${await readProviderError(response)}`);
      }

      const payload = (await response.json()) as {
        id?: string;
        data?: Array<{ b64_json?: string; url?: string }>;
      };
      const image = payload.data?.[0];
      if (!image) {
        throw new Error("Provider returned no image.");
      }

      if (image.b64_json) {
        return {
          mime_type: mimeTypeForFormat(input.output_format),
          bytes: Buffer.from(image.b64_json, "base64"),
          provider_request_id: payload.id,
        };
      }

      if (image.url) {
        return fetchImageUrl(image.url, input.output_format, payload.id);
      }

      throw new Error("Provider returned no image.");
    },
  };
}

export function buildOpenAICompatibleImagesUrl(baseUrl = "https://api.openai.com/v1"): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  if (trimmed.endsWith("/images/generations")) {
    return trimmed;
  }
  return `${trimmed}/images/generations`;
}

function buildPayload(input: ProviderGenerateImageInput): Record<string, unknown> {
  return {
    model: input.model,
    prompt: `${input.prompt}\n\nNegative prompt: ${input.negative_prompt}`,
    size: input.size,
    quality: input.quality,
    output_format: input.output_format,
  };
}

async function fetchImageUrl(
  url: string,
  outputFormat: "png" | "jpeg" | "webp",
  providerRequestId?: string,
): Promise<ProviderGenerateImageOutput> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Provider image URL could not be downloaded.");
  }
  return {
    mime_type: mimeTypeForFormat(outputFormat),
    bytes: new Uint8Array(await response.arrayBuffer()),
    provider_request_id: providerRequestId,
  };
}

async function readProviderError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: { message?: string } } | { message?: string };
    if ("error" in payload && payload.error?.message) {
      return payload.error.message;
    }
    if ("message" in payload && payload.message) {
      return payload.message;
    }
  } catch {
    // Fall back to status text below.
  }
  return response.statusText || `HTTP ${response.status}`;
}

function mimeTypeForFormat(format: "png" | "jpeg" | "webp"): "image/png" | "image/jpeg" | "image/webp" {
  const mimeTypes = {
    png: "image/png",
    jpeg: "image/jpeg",
    webp: "image/webp",
  } as const;

  return mimeTypes[format];
}
