import { app } from "electron";
import { mkdir, readFile, writeFile } from "fs/promises";
import { existsSync } from "fs";
import os from "os";
import path from "path";

interface DesktopEntry {
  name: string;
  command: string[];
  argument?: string;
  extraLines?: string[];
}

function quoteArgument(argument: string): string {
  const escaped = argument
    .replace(/\\/g, "\\\\\\\\")
    .replace(/["`$]/g, "\\\\$&")
    .replace(/%/g, "%%");
  return `"${escaped}"`;
}

function desktopEntryText(entry: DesktopEntry): string {
  const exec = entry.command.map(quoteArgument);
  if (entry.argument) exec.push(entry.argument);

  return [
    "[Desktop Entry]",
    "Type=Application",
    `Name=${entry.name}`,
    `Exec=${exec.join(" ")}`,
    ...(entry.extraLines ?? []),
    ""
  ].join("\n");
}

export async function isDesktopEntryWritten(
  entryPath: string,
  entry: DesktopEntry
): Promise<boolean> {
  try {
    return (await readFile(entryPath, "utf8")) === desktopEntryText(entry);
  } catch {
    return false;
  }
}

export async function writeDesktopEntry(
  entryPath: string,
  entry: DesktopEntry
): Promise<void> {
  if (await isDesktopEntryWritten(entryPath, entry)) return;

  await mkdir(path.dirname(entryPath), { recursive: true });
  await writeFile(entryPath, desktopEntryText(entry));
}

export function appCommand(): string[] {
  if (!app.isPackaged) return [process.execPath, app.getAppPath()];
  if (process.env.APPIMAGE) return [process.env.APPIMAGE];
  return [process.execPath];
}

export function bootstrapperCommand(): string[] {
  if (!app.isPackaged || process.env.APPIMAGE) return appCommand();

  const bootstrapper = path.join(path.dirname(process.execPath), "mutualzz");
  return existsSync(bootstrapper) ? [bootstrapper] : appCommand();
}

function userDirectory(variable: string, fallback: string): string {
  const configured = process.env[variable];
  return configured && path.isAbsolute(configured)
    ? configured
    : path.join(os.homedir(), fallback);
}

export function configDirectory(): string {
  return userDirectory("XDG_CONFIG_HOME", ".config");
}

export function dataDirectory(): string {
  return userDirectory("XDG_DATA_HOME", ".local/share");
}
