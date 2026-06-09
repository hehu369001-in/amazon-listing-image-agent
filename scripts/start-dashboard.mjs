import { spawn } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import { createConnection } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workspaceDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function developmentCacheDir(workspace) {
  return join(workspace, ".next-dev");
}

export async function cleanDevelopmentCache(workspace) {
  await rm(developmentCacheDir(workspace), { recursive: true, force: true });
}

export function dashboardArgs() {
  return ["next", "dev", "--port", "3001"];
}

export function dashboardPidFile(workspace) {
  return join(workspace, ".dashboard.pid");
}

export async function prepareDashboard(
  workspace,
  {
    stopPreviousDashboard = stopManagedDashboard,
    assertDashboardPortAvailable: assertPortAvailable = assertDashboardPortAvailable,
    cleanDevelopmentCache: cleanCache = cleanDevelopmentCache,
  } = {},
) {
  await stopPreviousDashboard(workspace);
  await assertPortAvailable();
  await cleanCache(workspace);
}

async function startDashboard() {
  await prepareDashboard(workspaceDir);

  const nextBin = join(workspaceDir, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, ...dashboardArgs().slice(1)], {
    cwd: workspaceDir,
    env: process.env,
    stdio: "inherit",
  });
  await writeFile(dashboardPidFile(workspaceDir), String(child.pid), "utf8");

  child.on("exit", async (code, signal) => {
    await removePidFileIfOwned(workspaceDir, child.pid);
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 1);
  });
}

async function stopManagedDashboard(workspace) {
  const pid = await readDashboardPid(workspace);
  if (pid === null) {
    return;
  }

  if (process.platform === "win32") {
    await runCommand("taskkill", ["/PID", String(pid), "/T", "/F"]);
  } else {
    try {
      process.kill(pid, "SIGTERM");
    } catch (error) {
      if (!isMissingProcessError(error)) {
        throw error;
      }
    }
  }

  await rm(dashboardPidFile(workspace), { force: true });
  await waitForDashboardPortRelease();
}

async function assertDashboardPortAvailable() {
  if (await isDashboardPortInUse()) {
    throw new Error(
      "Dashboard port 3001 is already in use by another process. Stop that process, then run npm.cmd run dashboard again.",
    );
  }
}

async function waitForDashboardPortRelease() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (!(await isDashboardPortInUse())) {
      return;
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
}

function isDashboardPortInUse() {
  return new Promise((resolvePromise) => {
    const socket = createConnection({ host: "127.0.0.1", port: 3001 });
    socket.once("connect", () => {
      socket.destroy();
      resolvePromise(true);
    });
    socket.once("error", () => {
      socket.destroy();
      resolvePromise(false);
    });
  });
}

async function readDashboardPid(workspace) {
  try {
    const pid = Number.parseInt(await readFile(dashboardPidFile(workspace), "utf8"), 10);
    return Number.isSafeInteger(pid) && pid > 0 ? pid : null;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function removePidFileIfOwned(workspace, pid) {
  if ((await readDashboardPid(workspace)) === pid) {
    await rm(dashboardPidFile(workspace), { force: true });
  }
}

function runCommand(command, args) {
  return new Promise((resolvePromise) => {
    const child = spawn(command, args, { stdio: "ignore" });
    child.once("error", () => resolvePromise());
    child.once("exit", () => resolvePromise());
  });
}

function isMissingProcessError(error) {
  return error instanceof Error && "code" in error && error.code === "ESRCH";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await startDashboard();
}
