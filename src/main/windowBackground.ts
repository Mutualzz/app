import { app, type BrowserWindow, ipcMain } from "electron";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const DEFAULT_BACKGROUND = "#0D0710";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function getBackgroundFilePath() {
  return join(app.getPath("userData"), "window-background.json");
}

export function readSavedBackground() {
  try {
    const saved = JSON.parse(readFileSync(getBackgroundFilePath(), "utf8"));
    return typeof saved?.color === "string" && HEX_COLOR.test(saved.color)
      ? saved.color
      : DEFAULT_BACKGROUND;
  } catch {
    return DEFAULT_BACKGROUND;
  }
}

export function setupWindowBackground(
  getWindow: () => BrowserWindow | null
): void {
  let currentColor = readSavedBackground();

  ipcMain.on("window:set-background", (_event, color: unknown) => {
    if (typeof color !== "string" || !HEX_COLOR.test(color)) return;
    if (color.toLowerCase() === currentColor.toLowerCase()) return;

    currentColor = color;
    getWindow()?.setBackgroundColor(color);

    try {
      writeFileSync(getBackgroundFilePath(), JSON.stringify({ color }));
    } catch (error) {
      console.error("Failed to save window background:", error);
    }
  });
}
