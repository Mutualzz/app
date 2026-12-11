import {
  detectPlatform,
  type Hotkey,
  type HotkeyRecorderOptions,
  normalizeHotkeyFromParsed,
  parseKeyboardEvent,
  PUNCTUATION_CODE_MAP,
  useHotkeyRecorder
} from "@tanstack/react-hotkeys";
import { useEffect, useRef } from "react";

function physicalHotkeyFromKeydown(event: KeyboardEvent): Hotkey | null {
  const baseKey = PUNCTUATION_CODE_MAP[event.code];
  if (!baseKey) return null;
  return normalizeHotkeyFromParsed(
    { ...parseKeyboardEvent(event), key: baseKey },
    detectPlatform()
  );
}

export function usePhysicalHotkeyRecorder(options: HotkeyRecorderOptions) {
  const physicalHotkeyRef = useRef<Hotkey | null>(null);

  const recorder = useHotkeyRecorder({
    ...options,
    onRecord: (hotkey) => {
      const physicalHotkey = physicalHotkeyRef.current;
      physicalHotkeyRef.current = null;
      options.onRecord(hotkey && physicalHotkey ? physicalHotkey : hotkey);
    }
  });

  useEffect(() => {
    if (!recorder.isRecording) return;

    const rememberPhysicalKey = (event: KeyboardEvent) => {
      physicalHotkeyRef.current = physicalHotkeyFromKeydown(event);
    };

    window.addEventListener("keydown", rememberPhysicalKey, true);
    return () => {
      window.removeEventListener("keydown", rememberPhysicalKey, true);
      physicalHotkeyRef.current = null;
    };
  }, [recorder.isRecording]);

  return recorder;
}
