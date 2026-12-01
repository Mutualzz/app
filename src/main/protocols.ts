import { app } from "electron";
import { execFile } from "child_process";
import path from "path";
import { promisify } from "util";
import { appCommand, dataDirectory, writeDesktopEntry } from "./desktopEntry";
import { setPendingDeepLink } from "./ipc";
import { getMainWindow } from "./windows";

const SCHEME = "mutualzz";
const SCHEME_HANDLER_FILE = "mutualzz-url-handler.desktop";
const runFile = promisify(execFile);

async function registerLinuxSchemeHandler(): Promise<void> {
  const mimeType = `x-scheme-handler/${SCHEME}`;
  await writeDesktopEntry(
    path.join(dataDirectory(), "applications", SCHEME_HANDLER_FILE),
    {
      name: "Mutualzz",
      command: appCommand(),
      argument: "%u",
      extraLines: ["NoDisplay=true", `MimeType=${mimeType};`]
    }
  );
  await runFile("xdg-mime", ["default", SCHEME_HANDLER_FILE, mimeType]);
}

export function registerProtocolClient(): void {
  if (process.platform === "linux") {
    registerLinuxSchemeHandler().catch((err) => {
      console.error(`Failed to register the ${SCHEME}:// protocol:`, err);
    });
    return;
  }

  if (app.isPackaged) {
    app.setAsDefaultProtocolClient(SCHEME);
  } else {
    app.setAsDefaultProtocolClient(SCHEME, process.execPath, [
      path.resolve(process.argv[1])
    ]);
  }
}

export function setupProtocols(): void {
  app.on("open-url", (event, url) => {
    event.preventDefault();
    const win = getMainWindow();
    if (!win || win.isDestroyed()) {
      setPendingDeepLink(url);
      return;
    }
    win.webContents.send("deep-link", url);
  });
}
