import type {
  ImageGenerationProvider,
  ProviderGenerateImageInput,
  ProviderGenerateImageOutput,
} from "@/lib/imageGeneration/providers";

const ALIBABA_WAN_ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation";

type AlibabaWanRequestInput = Pick<
  ProviderGenerateImageInput,
  "model" | "prompt" | "negative_prompt" | "size" | "reference_assets"
>;

export function createAlibabaWanProvider(): ImageGenerationProvider {
  return {
    id: "alibaba",
    display_name: "Alibaba Tongyi Wanxiang / Bailian",
    supports_reference_images: true,
    supported_sizes: ["1024x1024", "1024x1536", "1536x1024"],
    supported_output_formats: ["png", "jpeg"],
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
      const response = await fetch(ALIBABA_WAN_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${input.api_key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildAlibabaWanRequestBody(input)),
      });

      if (!response.ok) {
        throw new Error(`Alibaba Wan request failed: ${await readAlibabaWanError(response)}`);
      }

      const payload = (await response.json()) as {
        request_id?: string;
        output?: {
          choices?: Array<{
            message?: {
              content?: Array<{ image?: string; type?: string }>;
            };
          }>;
        };
      };
      const imageUrl = payload.output?.choices?.[0]?.message?.content?.find((item) => item.image)?.image;
      if (!imageUrl) {
        throw new Error("Alibaba Wan returned no image.");
      }

      return downloadAlibabaWanImage(imageUrl, input.output_format, payload.request_id);
    },
  };
}

export function buildAlibabaWanRequestBody(input: AlibabaWanRequestInput): Record<string, unknown> {
  return {
    model: input.model,
    input: {
      messages: [
        {
          role: "user",
          content: [
            { text: `${input.prompt}\n\nNegative prompt: ${input.negative_prompt}` },
            ...input.reference_assets.map((asset) => ({
              image: `data:${asset.mime_type};base64,${Buffer.from(asset.bytes).toString("base64")}`,
            })),
          ],
        },
      ],
    },
    parameters: {
      prompt_extend: true,
      watermark: false,
      n: 1,
      enable_interleave: false,
      size: normalizeAlibabaWanSize(input.size),
    },
  };
}

export function normalizeAlibabaWanSize(size: string): string {
  if (size === "1024x1024") {
    return "1K";
  }
  return size.replace("x", "*");
}

async function downloadAlibabaWanImage(
  imageUrl: string,
  outputFormat: "png" | "jpeg" | "webp",
  requestId?: string,
): Promise<ProviderGenerateImageOutput> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error("Alibaba Wan image URL could not be downloaded.");
  }

  return {
    mime_type: outputFormat === "jpeg" ? "image/jpeg" : "image/png",
    bytes: new Uint8Array(await response.arrayBuffer()),
    provider_request_id: requestId,
  };
}

async function readAlibabaWanError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: string; error?: { message?: string } };
    return payload.error?.message ?? payload.message ?? response.statusText;
  } catch {
    return response.statusText || `HTTP ${response.status}`;
  }
}
