import path from "path";
import { appCommand, dataDirectory, writeDesktopEntry } from "./desktopEntry";
import iconPng from "../../resources/icons/base/icon.png?asset";
import { copyFile, mkdir, readdir, readFile, rm } from "fs/promises";

const ENTRY_FILE = "mutualzz.desktop";
const ICON_NAME = "mutualzz";

function launchesAppImage(entryText: string, appimage: string): boolean {
  const lines = entryText.split(/\r?\n/).map((line) => line.trim());
  if (lines.includes("NoDisplay=true")) return false;
  return lines.some(
    (line) => line.startsWith("Exec=") && line.includes(appimage)
  );
}

async function hasOtherMenuEntry(
  applicationsDirectory: string,
  appimage: string
): Promise<boolean> {
  const fileNames = await readdir(applicationsDirectory).catch(() => []);
  for (const fileName of fileNames) {
    if (!fileName.endsWith(".desktop") || fileName === ENTRY_FILE) continue;
    const entryText = await readFile(
      path.join(applicationsDirectory, fileName),
      "utf8"
    ).catch(() => "");
    if (launchesAppImage(entryText, appimage)) return true;
  }
  return false;
}

export async function addAppImageToMenu(): Promise<void> {
  const appimage = process.env.APPIMAGE;
  if (process.platform !== "linux" || !appimage) return;

  const applicationsDirectory = path.join(dataDirectory(), "applications");
  const entryPath = path.join(applicationsDirectory, ENTRY_FILE);
  if (await hasOtherMenuEntry(applicationsDirectory, appimage)) {
    await rm(entryPath, { force: true });
    return;
  }

  const iconDirectory = path.join(
    dataDirectory(),
    "icons",
    "hicolor",
    "512x512",
    "apps"
  );
  await mkdir(iconDirectory, { recursive: true });
  await copyFile(iconPng, path.join(iconDirectory, `${ICON_NAME}.png`));

  await writeDesktopEntry(entryPath, {
    name: "Mutualzz",
    command: appCommand(),
    extraLines: [
      `Icon=${ICON_NAME}`,
      "Categories=Network;InstantMessaging;Chat;",
      "StartupWMClass=mutualzz-app",
      "Terminal=false"
    ]
  });
}
