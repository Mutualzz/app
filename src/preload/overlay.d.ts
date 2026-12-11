import type {
  OverlayAction,
  OverlayChatSnapshot,
  OverlayLabels,
  OverlayPageSettings,
  OverlayThemeSnapshot,
  OverlayToast,
  OverlayVoiceSnapshot
} from "../renderer/src/overlay/types";

export interface OverlayAPI {
  onInteractiveChange(callback: (interactive: boolean) => void): () => void;
  onVoiceChange(callback: (snapshot: OverlayVoiceSnapshot) => void): () => void;
  onToast(callback: (toast: OverlayToast) => void): () => void;
  onChatChange(callback: (snapshot: OverlayChatSnapshot) => void): () => void;
  onThemeChange(callback: (snapshot: OverlayThemeSnapshot) => void): () => void;
  onLabelsChange(callback: (labels: OverlayLabels) => void): () => void;
  onSettingsChange(
    callback: (settings: OverlayPageSettings) => void
  ): () => void;
  onResetPositions(callback: (resetId: number) => void): () => void;
  sendAction(action: OverlayAction): void;
}

declare global {
  interface Window {
    overlayApi?: OverlayAPI;
  }
}
