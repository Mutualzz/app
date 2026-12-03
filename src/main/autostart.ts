import { app } from "electron";
import { execFile } from "child_process";
import { existsSync } from "fs";
import { rm } from "fs/promises";
import path from "path";
import { promisify } from "util";
import {
  bootstrapperCommand,
  configDirectory,
  isDesktopEntryWritten,
  writeDesktopEntry
} from "./desktopEntry";

const AUTOSTART_NAME = "Mutualzz";
const WINDOWS_RUN_KEY =
  "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";

function windowsRegistryTool(): string {
  return path.join(
    process.env.SystemRoot || "C:\\Windows",
    "System32",
    "reg.exe"
  );
}

async function readWindowsRunCommand(): Promise<string | null> {
  try {
    const { stdout } = await promisify(execFile)(windowsRegistryTool(), [
      "query",
      WINDOWS_RUN_KEY,
      "/v",
      AUTOSTART_NAME
    ]);
    const line = stdout
      .split(/\r?\n/)
      .find((candidate) => candidate.includes("REG_SZ"));
    if (!line) return null;
    return line.slice(line.indexOf("REG_SZ") + "REG_SZ".length).trim();
  } catch {
    return null;
  }
}

function commandStartsWith(command: string, executable: string): boolean {
  const normalized = command.trim().toLowerCase();
  const target = executable.toLowerCase();
  return normalized.startsWith(`"${target}"`) || normalized === target;
}

function windowsBootstrapperPath(): string | null {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;

  const updateExe = path.join(localAppData, "Mutualzz", "Update.exe");
  return existsSync(updateExe) ? updateExe : null;
}

function autostartExecutablePath(): string {
  if (process.platform === "win32") {
    const bootstrapper = windowsBootstrapperPath();
    if (bootstrapper) return bootstrapper;
  }

  return process.execPath;
}

function linuxAutostart() {
  return {
    entryPath: path.join(
      configDirectory(),
      "autostart",
      app.isPackaged ? "mutualzz.desktop" : "mutualzz-dev.desktop"
    ),
    entry: {
      name: app.isPackaged ? AUTOSTART_NAME : `${AUTOSTART_NAME} (dev)`,
      command: bootstrapperCommand()
    }
  };
}

export async function setAutostart(enabled: boolean): Promise<void> {
  if (process.platform === "linux") {
    const { entryPath, entry } = linuxAutostart();
    if (enabled) await writeDesktopEntry(entryPath, entry);
    else await rm(entryPath, { force: true });
    return;
  }

  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: autostartExecutablePath(),
    name: AUTOSTART_NAME
  });
}

export async function repairAutostart(): Promise<void> {
  if (!app.isPackaged) return;

  if (process.platform === "linux") {
    const { entryPath, entry } = linuxAutostart();
    if (
      existsSync(entryPath) &&
      !(await isDesktopEntryWritten(entryPath, entry))
    ) {
      await writeDesktopEntry(entryPath, entry);
    }
    return;
  }

  if (process.platform !== "win32") return;
  const bootstrapper = windowsBootstrapperPath();
  if (!bootstrapper) return;
  const registered = await readWindowsRunCommand();
  if (registered === null || commandStartsWith(registered, bootstrapper))
    return;
  await promisify(execFile)(windowsRegistryTool(), [
    "add",
    WINDOWS_RUN_KEY,
    "/v",
    AUTOSTART_NAME,
    "/t",
    "REG_SZ",
    "/d",
    `"${bootstrapper}"`,
    "/f"
  ]);
}

export async function getAutostart(): Promise<boolean> {
  if (process.platform === "linux") {
    const { entryPath, entry } = linuxAutostart();
    return isDesktopEntryWritten(entryPath, entry);
  }

  const expected = autostartExecutablePath();
  const settings = app.getLoginItemSettings({
    path: expected
  });

  return settings.openAtLogin;
}
