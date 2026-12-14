import { is } from "@electron-toolkit/utils";
import {
  BrowserWindow,
  globalShortcut,
  ipcMain,
  type IpcMainEvent,
  type Rectangle,
  screen
} from "electron";
import { join } from "path";
import { readForegroundWindow } from "./foregroundWindow";
import { getMainWindow } from "./windows";

interface OverlayVoiceDisplay {
  members: "everyone" | "speaking";
  names: "always" | "speaking" | "never";
  avatarSize: "small" | "large";
}

interface OverlayWindowSettings {
  enabled: boolean;
  accelerator: string;
  voice: OverlayVoiceDisplay;
}

const DEFAULT_VOICE_DISPLAY: OverlayVoiceDisplay = {
  members: "everyone",
  names: "always",
  avatarSize: "small"
};

const FOREGROUND_POLL_MS = 1000;

let overlayWindow: BrowserWindow | null = null;
let interactive = false;
let overlayReady = false;
let overlayVisible = false;
let overlayTestMode = false;
let gameProcessIds = new Set<number>();
let foregroundTimer: ReturnType<typeof setInterval> | null = null;
let checkingForeground = false;
let registeredHotkey: string | null = null;
let pendingPositionReset: number | null = null;
let overlaySettings: OverlayWindowSettings = {
  enabled: false,
  accelerator: "Shift+\\",
  voice: DEFAULT_VOICE_DISPLAY
};
const rememberedPayloads = new Map<string, unknown>();

function registerOverlayHotkey() {
  unregisterOverlayHotkey();
  const { accelerator } = overlaySettings;
  if (!accelerator) return;

  let registered = false;
  try {
    registered = globalShortcut.register(accelerator, toggleOverlayInteractive);
  } catch {
    registered = false;
  }

  if (registered) registeredHotkey = accelerator;
  else console.warn(`Overlay hotkey ${accelerator} could not be registered`);
}

function unregisterOverlayHotkey() {
  if (registeredHotkey) globalShortcut.unregister(registeredHotkey);
  registeredHotkey = null;
}

function createOverlayWindow(): BrowserWindow | null {
  if (!overlaySettings.enabled) return null;
  if (overlayWindow && !overlayWindow.isDestroyed()) return overlayWindow;

  const { bounds } = screen.getPrimaryDisplay();

  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    webPreferences: {
      preload: join(__dirname, "../preload/overlay.js"),
      sandbox: true,
      contextIsolation: true
    }
  });

  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  overlayWindow.setIgnoreMouseEvents(true);

  overlayWindow.webContents.on("before-input-event", (event, input) => {
    if (interactive && input.type === "keyDown" && input.key === "Escape") {
      event.preventDefault();
      setOverlayInteractive(false);
    }
  });

  overlayWindow.webContents.on("did-finish-load", () => {
    for (const [channel, payload] of rememberedPayloads)
      overlayWindow?.webContents.send(channel, payload);
    if (pendingPositionReset !== null) {
      overlayWindow?.webContents.send(
        "overlay:reset-positions",
        pendingPositionReset
      );
      pendingPositionReset = null;
    }
  });

  overlayWindow.once("ready-to-show", () => {
    overlayReady = true;
    if (overlayVisible) overlayWindow?.showInactive();
  });
  overlayWindow.on("closed", () => {
    unregisterOverlayHotkey();
    interactive = false;
    overlayReady = false;
    overlayVisible = false;
    overlayWindow = null;
  });
  if (is.dev && process.env["ELECTRON_RENDERER_URL"])
    overlayWindow.loadURL(
      `${process.env["ELECTRON_RENDERER_URL"]}/overlay.html`
    );
  else overlayWindow.loadFile(join(__dirname, "../renderer/overlay.html"));

  return overlayWindow;
}

export function destroyOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.destroy();
  overlayWindow = null;
}

function showOverlay(displayBounds: Rectangle) {
  const window = createOverlayWindow();
  if (!window) return;

  const currentBounds = window.getBounds();
  if (
    currentBounds.x !== displayBounds.x ||
    currentBounds.y !== displayBounds.y ||
    currentBounds.width !== displayBounds.width ||
    currentBounds.height !== displayBounds.height
  )
    window.setBounds(displayBounds);

  if (overlayVisible) return;
  overlayVisible = true;
  registerOverlayHotkey();
  window.setAlwaysOnTop(true, "screen-saver");
  if (overlayReady) window.showInactive();
}

function hideOverlay() {
  if (!overlayVisible) return;
  if (interactive) setOverlayInteractive(false);
  overlayVisible = false;
  unregisterOverlayHotkey();
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.hide();
}

async function checkForegroundWindow() {
  if (checkingForeground || interactive) return;
  checkingForeground = true;

  try {
    const foreground = await readForegroundWindow();
    if (interactive) return;

    if (!foreground || !gameProcessIds.has(foreground.processId)) {
      hideOverlay();
      return;
    }

    const gameBounds = screen.screenToDipRect(null, foreground.bounds);
    showOverlay(screen.getDisplayMatching(gameBounds).bounds);
  } finally {
    checkingForeground = false;
  }
}

function updateForegroundWatcher() {
  const shouldWatch =
    process.platform === "win32" &&
    overlaySettings.enabled &&
    gameProcessIds.size > 0 &&
    !overlayTestMode;

  if (shouldWatch && !foregroundTimer) {
    foregroundTimer = setInterval(
      () => void checkForegroundWindow(),
      FOREGROUND_POLL_MS
    );
    void checkForegroundWindow();
  }

  if (!shouldWatch && foregroundTimer) {
    clearInterval(foregroundTimer);
    foregroundTimer = null;
  }

  if (!shouldWatch && !overlayTestMode) destroyOverlayWindow();
}

export function showOverlayForTesting() {
  overlayTestMode = true;
  showOverlay(screen.getPrimaryDisplay().bounds);
}

export function setOverlayInteractive(value: boolean) {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  interactive = value;

  overlayWindow.setIgnoreMouseEvents(!value);
  if (process.platform === "win32") {
    overlayWindow.setFocusable(value);
    if (value) overlayWindow.focus();
    else overlayWindow.blur();
  }

  overlayWindow.webContents.send("overlay:interactive", value);
}

export function toggleOverlayInteractive() {
  setOverlayInteractive(!interactive);
}

function forwardToOverlay(channel: string, remember: boolean) {
  ipcMain.on(channel, (event, payload: unknown) => {
    if (!isFromMainWindow(event)) return;

    if (remember) rememberedPayloads.set(channel, payload);
    if (overlayWindow && !overlayWindow.isDestroyed())
      overlayWindow.webContents.send(channel, payload);
  });
}

const MAX_MESSAGE_LENGTH = 2000;

type OverlayAction =
  | { type: "toggleMute" | "toggleDeafen" | "disconnect" | "openApp" | "close" }
  | { type: "openMessage"; channelId: string; messageId: string }
  | { type: "sendMessage"; channelId: string; content: string };

function readOverlayAction(value: unknown): OverlayAction | null {
  if (!value || typeof value !== "object") return null;
  const { type, channelId, messageId, content } = value as Record<
    string,
    unknown
  >;

  if (
    type === "sendMessage" &&
    typeof channelId === "string" &&
    typeof content === "string" &&
    content.trim().length > 0 &&
    content.length < MAX_MESSAGE_LENGTH
  )
    return { type, channelId, content };

  if (
    type === "toggleMute" ||
    type === "toggleDeafen" ||
    type === "disconnect" ||
    type === "openApp" ||
    type === "close"
  )
    return { type };

  if (
    type === "openMessage" &&
    typeof channelId === "string" &&
    typeof messageId === "string"
  )
    return { type, channelId, messageId };

  return null;
}

function readVoiceDisplay(value: unknown): OverlayVoiceDisplay {
  if (!value || typeof value !== "object") return DEFAULT_VOICE_DISPLAY;
  const { members, names, avatarSize } = value as Record<string, unknown>;
  return {
    members:
      members === "everyone" || members === "speaking"
        ? members
        : DEFAULT_VOICE_DISPLAY.members,
    names:
      names === "always" || names === "speaking" || names === "never"
        ? names
        : DEFAULT_VOICE_DISPLAY.names,
    avatarSize:
      avatarSize === "small" || avatarSize === "large"
        ? avatarSize
        : DEFAULT_VOICE_DISPLAY.avatarSize
  };
}

function readOverlayWindowSettings(
  value: unknown
): OverlayWindowSettings | null {
  if (!value || typeof value !== "object") return null;
  const { enabled, accelerator, voice } = value as Record<string, unknown>;
  if (typeof enabled !== "boolean" || typeof accelerator !== "string")
    return null;

  return {
    enabled,
    accelerator,
    voice: readVoiceDisplay(voice)
  };
}

function applyOverlayWindowSettings(nextSettings: OverlayWindowSettings) {
  const hotkeyChanged =
    nextSettings.accelerator !== overlaySettings.accelerator;
  overlaySettings = nextSettings;

  const pageSettings = {
    voice: nextSettings.voice
  };
  rememberedPayloads.set("overlay:settings", pageSettings);

  updateForegroundWatcher();

  if (!nextSettings.enabled) {
    destroyOverlayWindow();
    return;
  }

  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  if (hotkeyChanged && overlayVisible) registerOverlayHotkey();
  overlayWindow.webContents.send("overlay:settings", pageSettings);
}

function resetOverlayPositions() {
  const resetId = Date.now();
  if (overlayWindow && !overlayWindow.isDestroyed())
    overlayWindow.webContents.send("overlay:reset-positions", resetId);
  else pendingPositionReset = resetId;
}

function readProcessIds(value: unknown): Set<number> {
  if (!Array.isArray(value)) return new Set();
  return new Set(
    value.filter(
      (processId): processId is number =>
        Number.isInteger(processId) && processId > 0
    )
  );
}

function isFromMainWindow(event: IpcMainEvent) {
  const mainWindow = getMainWindow();
  return Boolean(mainWindow && event.sender === mainWindow.webContents);
}

function bringMainWindowForward() {
  const mainWindow = getMainWindow();
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

export function setupOverlayIPC() {
  forwardToOverlay("overlay:voice", true);
  forwardToOverlay("overlay:theme", true);
  forwardToOverlay("overlay:labels", true);
  forwardToOverlay("overlay:toast", false);
  forwardToOverlay("overlay:chat", true);

  ipcMain.on("overlay:window-settings", (event, payload: unknown) => {
    if (!isFromMainWindow(event)) return;
    const nextSettings = readOverlayWindowSettings(payload);
    if (nextSettings) applyOverlayWindowSettings(nextSettings);
  });

  ipcMain.on("overlay:games", (event, payload: unknown) => {
    if (!isFromMainWindow(event)) return;
    gameProcessIds = readProcessIds(payload);
    updateForegroundWatcher();
  });

  ipcMain.on("overlay:reset-positions", (event) => {
    if (isFromMainWindow(event)) resetOverlayPositions();
  });

  ipcMain.on("overlay:action", (event, payload: unknown) => {
    if (!overlayWindow || event.sender !== overlayWindow.webContents) return;

    const action = readOverlayAction(payload);
    const mainWindow = getMainWindow();
    if (!action || !mainWindow || mainWindow.isDestroyed()) return;

    if (action.type === "close") {
      setOverlayInteractive(false);
      return;
    }

    if (action.type === "openApp") {
      setOverlayInteractive(false);
      bringMainWindowForward();
      return;
    }

    if (action.type === "openMessage") {
      setOverlayInteractive(false);
      bringMainWindowForward();
    }

    mainWindow.webContents.send("overlay:action", action);
  });
}
