import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";

export type CallTileKind = "participant" | "screen" | "ringing" | "caller";

export interface CallTileData {
  key: string;
  userId: string;
  kind: CallTileKind;
}

const createTile = (userId: string, kind: CallTileKind): CallTileData => ({
  key: `${userId}:${kind}`,
  userId,
  kind
});

export function isInCall(app: AppStore, channel: Channel) {
  const status = app.voice.connectionStatus;
  return (
    app.voice.currentChannelId === channel.id &&
    (status === "connecting" || status === "connected")
  );
}

export function getCallTiles(app: AppStore, channel: Channel): CallTileData[] {
  const selfId = app.account?.id ? String(app.account.id) : null;
  const userIds = channel.voiceStates.map((state) => String(state.userId));

  if (selfId && isInCall(app, channel) && !userIds.includes(selfId))
    userIds.push(selfId);

  const call = app.calls.getCall(channel.id);
  const callerId = call && String(call.initiatorId);
  const ringingForMe = app.calls.isRingingForMe(channel.id);
  if (
    ringingForMe &&
    callerId &&
    call.status === "ringing" &&
    !userIds.includes(callerId)
  )
    userIds.push(callerId);

  const tiles: CallTileData[] = [];
  for (const userId of userIds) {
    const isCaller = ringingForMe && userId === callerId;
    tiles.push(createTile(userId, isCaller ? "caller" : "participant"));
    if (app.voice.isUserScreenSharing(userId))
      tiles.push(createTile(userId, "screen"));
  }

  for (const ringingId of call?.ringing ?? []) {
    const userId = String(ringingId);
    if (userId !== selfId && !userIds.includes(userId))
      tiles.push(createTile(userId, "ringing"));
  }

  return tiles;
}

export function isShowingVideo(app: AppStore, tile: CallTileData) {
  return tile.kind === "screen"
    ? !!app.voice.getScreenStreamForUser(tile.userId)
    : !!app.voice.getCameraStreamForUser(tile.userId);
}

export function hasCallVideo(app: AppStore, tiles: CallTileData[]) {
  return tiles.some(({ kind, userId }) => {
    if (kind === "screen") return true;
    if (kind !== "participant") return false;
    return userId === app.account?.id
      ? !!app.voice.getLocalCameraStream()
      : !!app.voice.getCameraStreamForUser(userId);
  });
}
