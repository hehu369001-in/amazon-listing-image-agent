import type { AssetMimeType, ImageProviderId } from "@/lib/schemas";
import { createAlibabaWanProvider } from "@/lib/imageGeneration/alibabaWanProvider";
import { createOpenAICompatibleProvider } from "@/lib/imageGeneration/openaiCompatibleProvider";

export type ProviderGenerateImageInput = {
  api_key: string;
  model: string;
  prompt: string;
  negative_prompt: string;
  size: string;
  quality: string;
  output_format: "png" | "jpeg" | "webp";
  reference_assets: Array<{
    id: string;
    mime_type: AssetMimeType;
    bytes: Uint8Array;
  }>;
  custom_base_url?: string;
};

export type ProviderGenerateImageOutput = {
  mime_type: AssetMimeType;
  bytes: Uint8Array;
  provider_request_id?: string;
};

export type ImageGenerationProvider = {
  id: ImageProviderId;
  display_name: string;
  supports_reference_images: boolean;
  supported_sizes: string[];
  supported_output_formats: Array<"png" | "jpeg" | "webp">;
  generateImage(input: ProviderGenerateImageInput): Promise<ProviderGenerateImageOutput>;
  testConnection(input: {
    api_key: string;
    model: string;
    custom_base_url?: string;
  }): Promise<{ ok: true } | { ok: false; message: string }>;
};

const providerMetadata = [
  {
    id: "openai",
    display_name: "OpenAI Images API",
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg", "webp"],
  },
  {
    id: "google",
    display_name: "Google Gemini / Imagen",
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg"],
  },
  {
    id: "alibaba",
    display_name: "Alibaba Tongyi Wanxiang / Bailian",
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg"],
  },
  {
    id: "custom_openai_compatible",
    display_name: "Custom OpenAI-Compatible",
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg", "webp"],
  },
] as const satisfies Array<Omit<ImageGenerationProvider, "generateImage" | "testConnection">>;

export function listImageGenerationProviders(): Array<Omit<ImageGenerationProvider, "generateImage" | "testConnection">> {
  return [...providerMetadata];
}

export function getImageGenerationProvider(providerId: string): Omit<ImageGenerationProvider, "generateImage" | "testConnection"> {
  const provider = providerMetadata.find((candidate) => candidate.id === providerId);
  if (!provider) {
    throw new Error("Unsupported image generation provider.");
  }
  return provider;
}

export function getExecutableImageGenerationProvider(providerId: string): ImageGenerationProvider {
  const metadata = getImageGenerationProvider(providerId);

  if (metadata.id === "openai") {
    return createOpenAICompatibleProvider({
      id: "openai",
      display_name: metadata.display_name,
      default_base_url: "https://api.openai.com/v1",
    });
  }

  if (metadata.id === "custom_openai_compatible") {
    return createOpenAICompatibleProvider({
      id: "custom_openai_compatible",
      display_name: metadata.display_name,
      default_base_url: "https://api.openai.com/v1",
    });
  }

  if (metadata.id === "alibaba") {
    return createAlibabaWanProvider();
  }

  return {
    ...metadata,
    async testConnection(input) {
      if (!input.api_key.trim()) {
        return { ok: false, message: "API key is required." };
      }
      if (!input.model.trim()) {
        return { ok: false, message: "Model is required." };
      }
      return { ok: true };
    },
    async generateImage() {
      throw new Error(`${metadata.display_name} adapter is not implemented in this MVP build yet.`);
    },
  };
}
