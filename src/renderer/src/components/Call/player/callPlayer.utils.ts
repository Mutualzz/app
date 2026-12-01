export type CallPlayerCorner =
  | "topLeft"
  | "topRight"
  | "bottomLeft"
  | "bottomRight";

export interface PlayerPosition {
  left: number;
  top: number;
}

interface AreaSize {
  width: number;
  height: number;
}

export const PLAYER_WIDTH = 320;
export const PLAYER_HEIGHT = 180;

export function clampToArea(
  position: PlayerPosition,
  area: AreaSize
): PlayerPosition {
  return {
    left: Math.max(0, Math.min(position.left, area.width - PLAYER_WIDTH)),
    top: Math.max(0, Math.min(position.top, area.height - PLAYER_HEIGHT))
  };
}

export function positionInCorner(
  corner: CallPlayerCorner,
  area: AreaSize
): PlayerPosition {
  const onRight = corner === "topRight" || corner === "bottomRight";
  const onBottom = corner === "bottomLeft" || corner === "bottomRight";

  return clampToArea(
    { left: onRight ? area.width : 0, top: onBottom ? area.height : 0 },
    area
  );
}

export function nearestCorner(
  position: PlayerPosition,
  area: AreaSize
): CallPlayerCorner {
  const onRight = position.left + PLAYER_WIDTH / 2 > area.width / 2;
  const onBottom = position.top + PLAYER_HEIGHT / 2 > area.height / 2;

  if (onBottom) return onRight ? "bottomRight" : "bottomLeft";
  return onRight ? "topRight" : "topLeft";
}
