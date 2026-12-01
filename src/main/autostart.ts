import { app } from "electron";
import { existsSync } from "fs";
import { rm } from "fs/promises";
import path from "path";
import {
  bootstrapperCommand,
  configDirectory,
  isDesktopEntryWritten,
  writeDesktopEntry
} from "./desktopEntry";

const AUTOSTART_NAME = "Mutualzz";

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
