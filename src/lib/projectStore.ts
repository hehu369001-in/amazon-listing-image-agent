import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import {
  type StoredProjectRecord,
  productInputSchema,
  storedProjectSchema,
} from "@/lib/schemas";
import { generatePromptPackage } from "@/lib/templateGenerator";
import { attachAssetsToProject, requireUniqueAssets } from "@/lib/assetStore";

const defaultProjectsDir = path.join(process.cwd(), "data", "projects");
const UUID_LIKE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let projectsDir = defaultProjectsDir;

export type StoredProject = StoredProjectRecord;

export async function createProject(rawInput: unknown): Promise<StoredProject> {
  const input = productInputSchema.parse(rawInput);
  await requireUniqueAssets(input.reference_info.reference_asset_ids);
  const output = generatePromptPackage(input);
  const now = new Date().toISOString();
  const project: StoredProject = {
    id: randomUUID(),
    product_name: input.product_basic_info.product_name,
    product_category: input.product_basic_info.product_category,
    target_marketplace: input.product_basic_info.target_marketplace,
    status: "generated",
    input,
    output,
    created_at: now,
    updated_at: now,
  };

  await saveProject(project);
  try {
    await attachAssetsToProject(input.reference_info.reference_asset_ids, project.id);
  } catch (error) {
    await fs.rm(projectPath(project.id), { force: true });
    throw error;
  }

  return project;
}

export async function listProjects(): Promise<StoredProject[]> {
  await ensureDataDir();

  const entries = await fs.readdir(projectsDir, { withFileTypes: true });
  const projects = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map(async (entry) => {
        const content = await fs.readFile(path.join(projectsDir, entry.name), "utf8");
        return storedProjectSchema.parse(JSON.parse(content));
      }),
  );

  return projects.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getProject(projectId: string): Promise<StoredProject | null> {
  let pathToProject: string;
  try {
    pathToProject = projectPath(projectId);
  } catch {
    return null;
  }

  try {
    const content = await fs.readFile(pathToProject, "utf8");
    return storedProjectSchema.parse(JSON.parse(content));
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function deleteProject(projectId: string): Promise<boolean> {
  let pathToProject: string;
  try {
    pathToProject = projectPath(projectId);
  } catch {
    return false;
  }

  try {
    await fs.rm(pathToProject);
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

async function saveProject(project: StoredProject): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(projectPath(project.id), JSON.stringify(project, null, 2), "utf8");
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(projectsDir, { recursive: true });
}

function projectPath(projectId: string): string {
  if (!UUID_LIKE_PATTERN.test(projectId)) {
    throw new Error("Invalid project id");
  }

  const resolvedPath = path.resolve(projectsDir, `${projectId}.json`);
  const resolvedDir = path.resolve(projectsDir);

  if (!resolvedPath.startsWith(`${resolvedDir}${path.sep}`)) {
    throw new Error("Invalid project path");
  }

  return resolvedPath;
}

export function setProjectStoreDirForTests(nextProjectsDir: string): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Project store directory can only be overridden in tests");
  }
  projectsDir = nextProjectsDir;
}

export function resetProjectStoreDirForTests(): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Project store directory can only be reset in tests");
  }
  projectsDir = defaultProjectsDir;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
