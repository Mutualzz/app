import type { Rectangle } from "electron";

export interface ForegroundWindowInfo {
  processId: number;
  bounds: Rectangle;
}

interface WindowRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface User32 {
  getForegroundWindow: () => unknown;
  getWindowThreadProcessId: (
    windowHandle: unknown,
    processIdOut: number[]
  ) => number;
  getWindowRect: (windowHandle: unknown, rectOut: WindowRect) => boolean;
  getAsyncKeyState: (virtualKey: number) => number;
  mapVirtualKey: (code: number, mapType: number) => number;
}

let user32Promise: Promise<User32 | null> | null = null;

async function loadUser32(): Promise<User32 | null> {
  if (process.platform !== "win32") return null;

  try {
    const { default: koffi } = await import("koffi");
    const library = koffi.load("user32.dll");

    const windowHandleType = koffi.pointer("HANDLE", koffi.opaque());
    koffi.alias("HWND", windowHandleType);
    koffi.alias("DWORD", "uint32_t");
    koffi.struct("RECT", {
      left: "int32_t",
      top: "int32_t",
      right: "int32_t",
      bottom: "int32_t"
    });

    return {
      getForegroundWindow: library.func("HWND __stdcall GetForegroundWindow()"),
      getWindowThreadProcessId: library.func(
        "DWORD __stdcall GetWindowThreadProcessId(HWND hWnd, _Out_ DWORD *lpdwProcessId)"
      ),
      getWindowRect: library.func(
        "bool __stdcall GetWindowRect(HWND hWnd, _Out_ RECT *lpRect)"
      ),
      getAsyncKeyState: library.func(
        "int16_t __stdcall GetAsyncKeyState(int vKey)"
      ),
      mapVirtualKey: library.func(
        "uint32_t __stdcall MapVirtualKeyW(uint32_t uCode, uint32_t uMapType)"
      )
    };
  } catch (error) {
    console.warn("Could not load user32", error);
    return null;
  }
}

export function getUser32() {
  user32Promise ??= loadUser32();
  return user32Promise;
}

export async function readForegroundWindow(): Promise<ForegroundWindowInfo | null> {
  const user32 = await getUser32();
  if (!user32) return null;

  const windowHandle = user32.getForegroundWindow();
  if (!windowHandle) return null;

  const processIdOut = [0];
  if (!user32.getWindowThreadProcessId(windowHandle, processIdOut)) return null;

  const rect: WindowRect = { left: 0, top: 0, right: 0, bottom: 0 };
  if (!user32.getWindowRect(windowHandle, rect)) return null;

  return {
    processId: processIdOut[0],
    bounds: {
      x: rect.left,
      y: rect.top,
      width: rect.right - rect.left,
      height: rect.bottom - rect.top
    }
  };
}
