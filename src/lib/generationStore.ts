import * as fs from "node:fs/promises";
import * as path from "node:path";

import { type GeneratedImageRecord, generatedImageRecordSchema } from "@/lib/schemas";

const defaultGenerationsDir = path.join(process.cwd(), "data", "generations");
const UUID_LIKE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let generationsDir = defaultGenerationsDir;

export async function appendGeneratedImageRecord(record: GeneratedImageRecord): Promise<void> {
  const cleanRecord = generatedImageRecordSchema.parse(record);
  const existing = await listGeneratedImages(cleanRecord.project_id);
  await writeProjectRecords(cleanRecord.project_id, [...existing, cleanRecord]);
}

export async function listGeneratedImages(projectId: string): Promise<GeneratedImageRecord[]> {
  const filePath = generationPath(projectId);

  try {
    const records = generatedImageRecordSchema.array().parse(JSON.parse(await fs.readFile(filePath, "utf8")));
    return records.sort((a, b) => {
      if (a.image_number !== b.image_number) {
        return a.image_number - b.image_number;
      }
      return a.created_at.localeCompare(b.created_at);
    });
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

export async function replaceGeneratedImageRecordForTests(record: GeneratedImageRecord): Promise<void> {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Generation records can only be replaced in tests.");
  }
  await writeProjectRecords(record.project_id, [generatedImageRecordSchema.parse(record)]);
}

async function writeProjectRecords(projectId: string, records: GeneratedImageRecord[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(
    generationPath(projectId),
    JSON.stringify(generatedImageRecordSchema.array().parse(records), null, 2),
    "utf8",
  );
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(generationsDir, { recursive: true });
}

function generationPath(projectId: string): string {
  if (!UUID_LIKE_PATTERN.test(projectId)) {
    throw new Error("Invalid project id");
  }

  const resolvedPath = path.resolve(generationsDir, `${projectId}.json`);
  const resolvedDir = path.resolve(generationsDir);
  if (!resolvedPath.startsWith(`${resolvedDir}${path.sep}`)) {
    throw new Error("Invalid generation path");
  }

  return resolvedPath;
}

export function setGenerationStoreDirForTests(nextGenerationsDir: string): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Generation store directory can only be overridden in tests");
  }
  generationsDir = nextGenerationsDir;
}

export function resetGenerationStoreDirForTests(): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Generation store directory can only be reset in tests");
  }
  generationsDir = defaultGenerationsDir;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
