import { app } from "electron";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Worker } from "node:worker_threads";
import createMediaRemoteWorker from "./mediaRemoteWorker?nodeWorker";
import type {
  MediaSnapshot,
  MediaThumbnail,
  MediaWorkerMessage
} from "./mediaSnapshot";
import createMediaWorker from "./mediaWorker?nodeWorker";
import createMprisWorker from "./mprisWorker?nodeWorker";

let mediaWorker: Worker | null = null;
let latestMedia: MediaSnapshot | null = null;
let latestThumbnail: MediaThumbnail | null = null;
let mediaUpdatedListener: (() => void) | null = null;

export function getLatestMedia() {
  return latestMedia;
}

export function getLatestMediaThumbnail() {
  if (!latestMedia || latestThumbnail?.trackKey !== latestMedia.trackKey)
    return null;
  return latestThumbnail;
}

export function setMediaUpdatedListener(listener: () => void) {
  mediaUpdatedListener = listener;
}

function mediaRemoteLibraryPath() {
  const root = app.isPackaged
    ? join(process.resourcesPath, "app.asar.unpacked")
    : app.getAppPath();
  return join(root, "resources/mediaremote/libMediaRemoteAdapter.dylib");
}

function createPlatformWorker() {
  if (process.platform === "win32") return createMediaWorker({});
  if (process.platform === "linux") return createMprisWorker({});
  if (process.platform !== "darwin") return null;

  const libraryPath = mediaRemoteLibraryPath();
  if (!existsSync(libraryPath)) {
    console.warn("[Media] MediaRemote adapter not found", libraryPath);
    return null;
  }
  return createMediaRemoteWorker({ workerData: { libraryPath } });
}

export function startMediaWatcher() {
  if (mediaWorker) return;

  mediaWorker = createPlatformWorker();
  if (!mediaWorker) return;

  mediaWorker.on("message", (message: MediaWorkerMessage) => {
    if (message.kind === "thumbnail") {
      latestThumbnail = { trackKey: message.trackKey, bytes: message.bytes };
    } else {
      latestMedia = message.snapshot;
    }
    mediaUpdatedListener?.();
  });

  mediaWorker.on("error", (err) => {
    console.error("[Media] worker error", err);
  });

  mediaWorker.on("exit", (code) => {
    console.log("[Media] worker exited", code);
    mediaWorker = null;
    latestMedia = null;
    mediaUpdatedListener?.();
    latestThumbnail = null;
  });
}

export function stopMediaWatcher() {
  void mediaWorker?.terminate();
  mediaWorker = null;
  latestMedia = null;
  latestThumbnail = null;
}
