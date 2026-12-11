import { BrowserWindow, ipcMain, type IpcMainEvent } from "electron";
import { getUser32 } from "./foregroundWindow";
import { getMainWindow } from "./windows";

const POLL_INTERVAL_MS = 15;
const KEY_DOWN_BIT = 0x8000;
const MAPVK_VSC_TO_VK_EX = 3;

const FIXED_VIRTUAL_KEYS: Record<string, number> = {
  Numpad0: 0x60,
  Numpad1: 0x61,
  Numpad2: 0x62,
  Numpad3: 0x63,
  Numpad4: 0x64,
  Numpad5: 0x65,
  Numpad6: 0x66,
  Numpad7: 0x67,
  Numpad8: 0x68,
  Numpad9: 0x69,
  NumpadMultiply: 0x6a,
  NumpadAdd: 0x6b,
  NumpadSubtract: 0x6d,
  NumpadDecimal: 0x6e,
  NumpadDivide: 0x6f,
  NumLock: 0x90,
  Pause: 0x13
};

const SCAN_CODES: Record<string, number> = {
  Escape: 0x01,
  Digit1: 0x02,
  Digit2: 0x03,
  Digit3: 0x04,
  Digit4: 0x05,
  Digit5: 0x06,
  Digit6: 0x07,
  Digit7: 0x08,
  Digit8: 0x09,
  Digit9: 0x0a,
  Digit0: 0x0b,
  Minus: 0x0c,
  Equal: 0x0d,
  Backspace: 0x0e,
  Tab: 0x0f,
  KeyQ: 0x10,
  KeyW: 0x11,
  KeyE: 0x12,
  KeyR: 0x13,
  KeyT: 0x14,
  KeyY: 0x15,
  KeyU: 0x16,
  KeyI: 0x17,
  KeyO: 0x18,
  KeyP: 0x19,
  BracketLeft: 0x1a,
  BracketRight: 0x1b,
  Enter: 0x1c,
  ControlLeft: 0x1d,
  KeyA: 0x1e,
  KeyS: 0x1f,
  KeyD: 0x20,
  KeyF: 0x21,
  KeyG: 0x22,
  KeyH: 0x23,
  KeyJ: 0x24,
  KeyK: 0x25,
  KeyL: 0x26,
  Semicolon: 0x27,
  Quote: 0x28,
  Backquote: 0x29,
  ShiftLeft: 0x2a,
  Backslash: 0x2b,
  KeyZ: 0x2c,
  KeyX: 0x2d,
  KeyC: 0x2e,
  KeyV: 0x2f,
  KeyB: 0x30,
  KeyN: 0x31,
  KeyM: 0x32,
  Comma: 0x33,
  Period: 0x34,
  Slash: 0x35,
  ShiftRight: 0x36,
  AltLeft: 0x38,
  Space: 0x39,
  CapsLock: 0x3a,
  F1: 0x3b,
  F2: 0x3c,
  F3: 0x3d,
  F4: 0x3e,
  F5: 0x3f,
  F6: 0x40,
  F7: 0x41,
  F8: 0x42,
  F9: 0x43,
  F10: 0x44,
  ScrollLock: 0x46,
  IntlBackslash: 0x56,
  F11: 0x57,
  F12: 0x58,
  F13: 0x64,
  F14: 0x65,
  F15: 0x66,
  F16: 0x67,
  F17: 0x68,
  F18: 0x69,
  F19: 0x6a,
  F20: 0x6b,
  F21: 0x6c,
  F22: 0x6d,
  F23: 0x6e,
  F24: 0x76,
  NumpadEnter: 0xe01c,
  ControlRight: 0xe01d,
  AltRight: 0xe038,
  Home: 0xe047,
  ArrowUp: 0xe048,
  PageUp: 0xe049,
  ArrowLeft: 0xe04b,
  ArrowRight: 0xe04d,
  End: 0xe04f,
  ArrowDown: 0xe050,
  PageDown: 0xe051,
  Insert: 0xe052,
  Delete: 0xe053,
  MetaLeft: 0xe05b,
  MetaRight: 0xe05c,
  ContextMenu: 0xe05d
};

let pollTimer: ReturnType<typeof setInterval> | null = null;
let watchedCode: string | null = null;
let reportedPressed = false;

function sendPressed(pressed: boolean) {
  if (reportedPressed === pressed) return;
  reportedPressed = pressed;
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed())
    mainWindow.webContents.send("ptt:global-state", pressed);
}

function stopWatching() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
  watchedCode = null;
  sendPressed(false);
}

async function startWatching(code: string) {
  const user32 = await getUser32();
  if (!user32 || watchedCode !== code) return;

  const scanCode = SCAN_CODES[code];
  const virtualKey =
    FIXED_VIRTUAL_KEYS[code] ??
    (scanCode === undefined
      ? 0
      : user32.mapVirtualKey(scanCode, MAPVK_VSC_TO_VK_EX));
  if (!virtualKey) return;

  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    const mainWindow = getMainWindow();
    const mainWindowFocused =
      !!mainWindow && BrowserWindow.getFocusedWindow() === mainWindow;
    if (mainWindowFocused) {
      sendPressed(false);
      return;
    }
    sendPressed((user32.getAsyncKeyState(virtualKey) & KEY_DOWN_BIT) !== 0);
  }, POLL_INTERVAL_MS);
}

function isFromMainWindow(event: IpcMainEvent) {
  const mainWindow = getMainWindow();
  return Boolean(mainWindow && event.sender === mainWindow.webContents);
}

export function stopGlobalPushToTalk() {
  stopWatching();
}

export function setupGlobalPushToTalkIPC() {
  ipcMain.on("ptt:watch", (event, code: unknown) => {
    if (!isFromMainWindow(event)) return;
    const nextCode =
      process.platform === "win32" && typeof code === "string" && code
        ? code
        : null;
    if (nextCode === watchedCode) return;
    stopWatching();
    if (!nextCode) return;
    watchedCode = nextCode;
    void startWatching(nextCode);
  });
}
