import { app, type BrowserWindow } from "electron";
import { electronApp, optimizer } from "@electron-toolkit/utils";
import { setupIPC, setPendingDeepLink } from "./ipc";
import { createMainWindow, setQuitting, setupWindowIPC } from "./windows";
import { registerProtocolClient, setupProtocols } from "./protocols";
import { trayManager } from "./tray";
import { setupCodecIPC } from "./codec";
import { initUpdaterHandlers } from "./updater";
import {
  handOffToUpdater,
  initRuntimeHandlers,
  shouldHandOffToUpdater
} from "./runtime";
import { setupDisplayMedia } from "./displayMedia";
import { setupUserAgent } from "./userAgent";
import { stopProcessCache } from "./processCache";
import { stopRpc } from "./rpc";
import { stopMediaWatcher } from "./media";
import { repairAutostart } from "./autostart";
import {
  setupGlobalPushToTalkIPC,
  stopGlobalPushToTalk
} from "./globalPushToTalk";
import {
  destroyOverlayWindow,
  setupOverlayIPC,
  showOverlayForTesting
} from "./overlay";
import { addAppImageToMenu } from "./appMenuEntry";

app.setName("Mutualzz");

let mainWindow: BrowserWindow | null = null;

if (shouldHandOffToUpdater()) {
  handOffToUpdater(startElectron);
} else {
  startElectron();
}

function startElectron() {
  const gotSingleInstanceLock = app.requestSingleInstanceLock();

  if (!gotSingleInstanceLock) app.quit();

  setupProtocols();

  app.on("second-instance", (_, argv) => {
    const existingWindow = mainWindow;
    if (!existingWindow) return;

    if (existingWindow.isMinimized()) existingWindow.restore();
    if (!existingWindow.isVisible()) existingWindow.show();
    existingWindow.focus();

    const url = argv.find((argument) => argument.startsWith("mutualzz://"));
    if (url) existingWindow.webContents.send("deep-link", url);
  });

  app.whenReady().then(() => {
    electronApp.setAppUserModelId("com.mutualzz.app");
    setupUserAgent();
    setupDisplayMedia();

    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    mainWindow = createMainWindow();
    if (process.env.MZ_OVERLAY_TEST === "1") showOverlayForTesting();

    const startupDeepLink = process.argv.find((arg) =>
      arg.startsWith("mutualzz://")
    );
    if (startupDeepLink) setPendingDeepLink(startupDeepLink);

    initUpdaterHandlers();
    initRuntimeHandlers();
    setupWindowIPC();
    setupOverlayIPC();
    setupGlobalPushToTalkIPC();
    setupCodecIPC();
    setupIPC();
    trayManager.initialize(mainWindow);

    registerProtocolClient();
    void addAppImageToMenu().catch((error) => {
      console.error("Failed to add Mutualzz to the app menu:", error);
    });
    void repairAutostart().catch((error) => {
      console.error("Failed to repair autostart:", error);
    });

    app.on("activate", () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        mainWindow = createMainWindow();
        trayManager.initialize(mainWindow);
      } else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("before-quit", () => {
    destroyOverlayWindow();
    setQuitting(true);
  });

  app.on("will-quit", () => {
    stopGlobalPushToTalk();
    stopProcessCache();
    stopRpc();
    stopMediaWatcher();
    trayManager.destroy();
  });
}
