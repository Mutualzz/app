import type { CallTileData } from "./callTiles";

export interface CallStageActions {
  focusedKey: string | null;
  isFullscreen: boolean;
  stripVisible: boolean;
  canToggleStrip: boolean;
  toggleStrip: () => void;
  focus: (tile: CallTileData) => void;
  clearFocus: () => void;
  toggleFullscreen: (tile: CallTileData) => void;
}

export const canFocusTile = (tile: CallTileData) =>
  tile.kind === "participant" || tile.kind === "screen";
