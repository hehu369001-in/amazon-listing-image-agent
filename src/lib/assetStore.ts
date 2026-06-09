import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import {
  type AssetMetadata,
  type AssetMimeType,
  assetMetadataSchema,
  assetMimeTypeSchema,
} from "@/lib/schemas";

const MAX_ASSET_SIZE_BYTES = 5 * 1024 * 1024;
const TEMPORARY_ASSET_LIFETIME_MS = 24 * 60 * 60 * 1000;
const UUID_LIKE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const defaultAssetsDir = path.join(process.cwd(), "data", "assets");

let assetsDir = defaultAssetsDir;

export type AssetRecord = {
  metadata: AssetMetadata;
  bytes: Buffer;
};

export type CreateAssetInput = {
  original_name: string;
  mime_type: string;
  bytes: Buffer;
};

export async function createAsset(input: CreateAssetInput, now = new Date()): Promise<AssetMetadata> {
  const mimeType = parseMimeType(input.mime_type);
  if (input.bytes.byteLength > MAX_ASSET_SIZE_BYTES) {
    throw new Error("Product reference images must be 5 MB or smaller.");
  }

  const id = randomUUID();
  const extension = extensionForMimeType(mimeType);
  const storedName = `${id}.${extension}`;
  const timestamp = now.toISOString();
  const metadata = assetMetadataSchema.parse({
    id,
    original_name: input.original_name,
    stored_name: storedName,
    mime_type: mimeType,
    size_bytes: input.bytes.byteLength,
    status: "temporary",
    created_at: timestamp,
    updated_at: timestamp,
  });

  await ensureDataDir();
  await fs.writeFile(binaryPath(metadata), input.bytes);
  await writeMetadata(metadata);

  return metadata;
}

export async function getAsset(assetId: string): Promise<AssetRecord | null> {
  const metadata = await getAssetMetadata(assetId);
  if (metadata === null) {
    return null;
  }

  try {
    return {
      metadata,
      bytes: await fs.readFile(binaryPath(metadata)),
    };
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function getAssetMetadata(assetId: string): Promise<AssetMetadata | null> {
  let metadataFile: string;
  try {
    metadataFile = metadataPath(assetId);
  } catch {
    return null;
  }

  try {
    return assetMetadataSchema.parse(JSON.parse(await fs.readFile(metadataFile, "utf8")));
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function deleteTemporaryAsset(assetId: string): Promise<void> {
  const metadata = await requireAssetMetadata(assetId);
  if (metadata.status === "attached") {
    throw new Error("Attached product reference images cannot be deleted.");
  }

  await removeAssetFiles(metadata);
}

export async function attachAssetsToProject(assetIds: string[], projectId: string, now = new Date()): Promise<void> {
  const assets = await requireUniqueAssets(assetIds);
  const timestamp = now.toISOString();

  await Promise.all(
    assets.map((metadata) =>
      writeMetadata({
        ...metadata,
        status: "attached",
        project_id: projectId,
        updated_at: timestamp,
      }),
    ),
  );
}

export async function requireUniqueAssets(assetIds: string[]): Promise<AssetMetadata[]> {
  if (assetIds.length > 3) {
    throw new Error("A project can include at most 3 product reference images.");
  }
  if (new Set(assetIds).size !== assetIds.length) {
    throw new Error("Product reference image IDs must be unique.");
  }

  const assets = await Promise.all(assetIds.map(requireAssetMetadata));
  if (assets.some((metadata) => metadata.status === "attached")) {
    throw new Error("Attached product reference images cannot be reused by another project.");
  }

  return assets;
}

export async function cleanupExpiredTemporaryAssets(now = new Date()): Promise<void> {
  await ensureDataDir();
  const entries = await fs.readdir(assetsDir, { withFileTypes: true });
  const metadataFiles = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json"));

  await Promise.all(
    metadataFiles.map(async (entry) => {
      const metadata = assetMetadataSchema.parse(JSON.parse(await fs.readFile(path.join(assetsDir, entry.name), "utf8")));
      const age = now.getTime() - new Date(metadata.created_at).getTime();
      if (metadata.status === "temporary" && age > TEMPORARY_ASSET_LIFETIME_MS) {
        await removeAssetFiles(metadata);
      }
    }),
  );
}

export function assetUrl(assetId: string): string {
  assertValidAssetId(assetId);
  return `/api/assets/${assetId}`;
}

async function requireAssetMetadata(assetId: string): Promise<AssetMetadata> {
  const metadata = await getAssetMetadata(assetId);
  if (metadata === null) {
    throw new Error("Product reference image was not found. Upload it again.");
  }
  return metadata;
}

async function writeMetadata(metadata: AssetMetadata): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(metadataPath(metadata.id), JSON.stringify(assetMetadataSchema.parse(metadata), null, 2), "utf8");
}

async function removeAssetFiles(metadata: AssetMetadata): Promise<void> {
  await Promise.all([
    fs.rm(metadataPath(metadata.id), { force: true }),
    fs.rm(binaryPath(metadata), { force: true }),
  ]);
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(assetsDir, { recursive: true });
}

function metadataPath(assetId: string): string {
  assertValidAssetId(assetId);
  return path.join(assetsDir, `${assetId}.json`);
}

function binaryPath(metadata: AssetMetadata): string {
  const resolvedPath = path.resolve(assetsDir, metadata.stored_name);
  const resolvedDir = path.resolve(assetsDir);
  if (!resolvedPath.startsWith(`${resolvedDir}${path.sep}`)) {
    throw new Error("Invalid asset path");
  }
  return resolvedPath;
}

function assertValidAssetId(assetId: string): void {
  if (!UUID_LIKE_PATTERN.test(assetId)) {
    throw new Error("Invalid asset id");
  }
}

function parseMimeType(value: string): AssetMimeType {
  const result = assetMimeTypeSchema.safeParse(value);
  if (!result.success) {
    throw new Error("Product reference images must be JPG, PNG, or WebP.");
  }
  return result.data;
}

function extensionForMimeType(mimeType: AssetMimeType): string {
  return {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[mimeType];
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

export function setAssetStoreDirForTests(nextAssetsDir: string): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Asset store directory can only be overridden in tests");
  }
  assetsDir = nextAssetsDir;
}

export function resetAssetStoreDirForTests(): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Asset store directory can only be reset in tests");
  }
  assetsDir = defaultAssetsDir;
}
