export const CALL_TILE_GAP = 8;
export const TILE_ASPECT = 16 / 9;
export const STRIP_TILE_WIDTH = 160;
export const STRIP_TILE_HEIGHT = 90;

const MIN_TILE_WIDTH = 140;

export interface CallGridLayout {
  columns: number;
  tileWidth: number;
  tileHeight: number;
}

const layoutFor = (columns: number, tileWidth: number): CallGridLayout => ({
  columns,
  tileWidth: Math.floor(tileWidth),
  tileHeight: Math.floor(tileWidth / TILE_ASPECT)
});

export function fitCallGrid(
  tileCount: number,
  width: number,
  height: number
): CallGridLayout | null {
  if (tileCount === 0 || width <= 0 || height <= 0) return null;

  let bestColumns = 1;
  let bestWidth = 0;

  for (let columns = 1; columns <= tileCount; columns++) {
    const rows = Math.ceil(tileCount / columns);
    const widthLimit = (width - CALL_TILE_GAP * (columns - 1)) / columns;
    const heightLimit = (height - CALL_TILE_GAP * (rows - 1)) / rows;
    const tileWidth = Math.min(widthLimit, heightLimit * TILE_ASPECT);

    if (tileWidth > bestWidth) {
      bestColumns = columns;
      bestWidth = tileWidth;
    }
  }

  const minWidth = Math.min(MIN_TILE_WIDTH, width);
  if (bestWidth >= minWidth) return layoutFor(bestColumns, bestWidth);

  const columnsThatFit = Math.floor(
    (width + CALL_TILE_GAP) / (minWidth + CALL_TILE_GAP)
  );
  return layoutFor(Math.min(tileCount, Math.max(1, columnsThatFit)), minWidth);
}

export interface CallFocusLayout {
  strip: "side" | "below" | null;
  tileWidth: number;
  tileHeight: number;
}

const fitAspect = (aspect: number, width: number, height: number) => {
  const tileWidth = Math.max(0, Math.min(width, height * aspect));
  return {
    tileWidth: Math.floor(tileWidth),
    tileHeight: Math.floor(tileWidth / aspect)
  };
};

export function fitCallFocus(
  aspect: number,
  width: number,
  height: number,
  hasStrip: boolean
): CallFocusLayout {
  if (!hasStrip) return { strip: null, ...fitAspect(aspect, width, height) };

  const side = fitAspect(
    aspect,
    width - STRIP_TILE_WIDTH - CALL_TILE_GAP,
    height
  );
  const below = fitAspect(
    aspect,
    width,
    height - STRIP_TILE_HEIGHT - CALL_TILE_GAP
  );

  return side.tileWidth >= below.tileWidth
    ? { strip: "side", ...side }
    : { strip: "below", ...below };
}
