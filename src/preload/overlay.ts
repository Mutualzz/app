import { contextBridge, ipcRenderer } from "electron";
import type {
  OverlayAction,
  OverlayChatSnapshot,
  OverlayLabels,
  OverlayPageSettings,
  OverlayThemeSnapshot,
  OverlayToast,
  OverlayVoiceSnapshot
} from "../renderer/src/overlay/types";

function createChannel<Payload>(channel: string, replay: boolean) {
  let latest: Payload | undefined;
  const callbacks = new Set<(payload: Payload) => void>();

  ipcRenderer.on(channel, (_event, payload: Payload) => {
    if (replay) latest = payload;
    for (const callback of callbacks) callback(payload);
  });

  return (callback: (payload: Payload) => void) => {
    callbacks.add(callback);
    if (latest !== undefined) callback(latest);
    return () => {
      callbacks.delete(callback);
    };
  };
}

const overlayApi = {
  onInteractiveChange: createChannel<boolean>("overlay:interactive", true),
  onVoiceChange: createChannel<OverlayVoiceSnapshot>("overlay:voice", true),
  onThemeChange: createChannel<OverlayThemeSnapshot>("overlay:theme", true),
  onToast: createChannel<OverlayToast>("overlay:toast", false),
  onChatChange: createChannel<OverlayChatSnapshot>("overlay:chat", true),
  onLabelsChange: createChannel<OverlayLabels>("overlay:labels", true),
  onSettingsChange: createChannel<OverlayPageSettings>(
    "overlay:settings",
    true
  ),
  onResetPositions: createChannel<number>("overlay:reset-positions", true),
  sendAction: (action: OverlayAction) =>
    ipcRenderer.send("overlay:action", action)
};

contextBridge.exposeInMainWorld("overlayApi", overlayApi);
