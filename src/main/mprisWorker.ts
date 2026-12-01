import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parentPort } from "node:worker_threads";
import {
  Message,
  MessageFlag,
  MessageType,
  Variant,
  sessionBus
} from "@jellybrick/dbus-next";
import { findMediaApp } from "../renderer/src/presence/mediaApps";
import {
  MAX_THUMBNAIL_BYTES,
  REPORT_DEBOUNCE_MS,
  hasMeaningfulChange,
  type MediaSnapshot
} from "./mediaSnapshot";

const NAME_PREFIX = "org.mpris.MediaPlayer2.";
const PROXY_PLAYER = "org.mpris.MediaPlayer2.playerctld";
const PLAYER_PATH = "/org/mpris/MediaPlayer2";
const ROOT_INTERFACE = "org.mpris.MediaPlayer2";
const PLAYER_INTERFACE = "org.mpris.MediaPlayer2.Player";
const PROPERTIES_INTERFACE = "org.freedesktop.DBus.Properties";
const BUS_NAME = "org.freedesktop.DBus";
const BUS_PATH = "/org/freedesktop/DBus";
const CALL_TIMEOUT_MS = 5000;
const ARTWORK_TIMEOUT_MS = 10_000;
const MICROSECONDS_PER_MILLISECOND = 1000;

const MATCH_RULES = [
  `type='signal',interface='${PROPERTIES_INTERFACE}',path='${PLAYER_PATH}'`,
  `type='signal',interface='${PLAYER_INTERFACE}',path='${PLAYER_PATH}'`,
  `type='signal',sender='${BUS_NAME}',interface='${BUS_NAME}',member='NameOwnerChanged',arg0namespace='${ROOT_INTERFACE}'`
];

interface PlayerState {
  busName: string;
  snapshot: MediaSnapshot;
  artworkUrl: string | null;
  isKnownApp: boolean;
}

const bus = sessionBus();

let currentBusName: string | null = null;
let lastSent: MediaSnapshot | null = null;
let currentTrackKey: string | null = null;
let lastThumbnailKey: string | null = null;
let pendingThumbnailKey: string | null = null;
let reportTimer: ReturnType<typeof setTimeout> | null = null;
let isReporting = false;
let needsAnotherReport = false;

bus.on("error", (error) => {
  console.error("[Media] session bus error", error);
});

async function call(
  destination: string,
  path: string,
  interfaceName: string,
  member: string,
  signature = "",
  body: unknown[] = []
): Promise<unknown> {
  const message = new Message({
    destination,
    path,
    interface: interfaceName,
    member,
    signature,
    body,
    flags: MessageFlag.NO_AUTO_START
  });

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const reply = await Promise.race([
      bus.call(message),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error(`${member} timed out`)),
          CALL_TIMEOUT_MS
        );
      })
    ]);
    return reply?.body[0];
  } finally {
    clearTimeout(timeout);
  }
}

async function getProperty(
  busName: string,
  interfaceName: string,
  property: string
): Promise<unknown> {
  try {
    const value = await call(
      busName,
      PLAYER_PATH,
      PROPERTIES_INTERFACE,
      "Get",
      "ss",
      [interfaceName, property]
    );
    return value instanceof Variant ? value.value : undefined;
  } catch {
    return undefined;
  }
}

const toText = (value: unknown) => (typeof value === "string" ? value : "");

const toTextList = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === "string").join(", ")
    : toText(value);

const toMilliseconds = (value: unknown) =>
  typeof value === "bigint" || typeof value === "number"
    ? Math.trunc(Number(value) / MICROSECONDS_PER_MILLISECOND)
    : 0;

async function readPlayer(busName: string): Promise<PlayerState | null> {
  const metadata = await getProperty(busName, PLAYER_INTERFACE, "Metadata");
  if (!metadata || typeof metadata !== "object") return null;

  const entries = metadata as Record<string, Variant | undefined>;
  const title = toText(entries["xesam:title"]?.value);
  if (!title) return null;

  const [playbackStatus, identity] = await Promise.all([
    getProperty(busName, PLAYER_INTERFACE, "PlaybackStatus"),
    getProperty(busName, ROOT_INTERFACE, "Identity")
  ]);
  const positionMs = toMilliseconds(
    await getProperty(busName, PLAYER_INTERFACE, "Position")
  );
  const now = Date.now();

  const sourceAppId = toText(identity) || busName.slice(NAME_PREFIX.length);
  const artist = toTextList(entries["xesam:artist"]?.value);
  const album = toText(entries["xesam:album"]?.value);
  const isPlaying = playbackStatus === "Playing";

  return {
    busName,
    snapshot: {
      trackKey: [sourceAppId, title, artist, album].join("|"),
      sourceAppId,
      title,
      artist,
      album,
      positionMs,
      durationMs: toMilliseconds(entries["mpris:length"]?.value),
      isPlaying,
      startedAt: isPlaying ? now - positionMs : null
    },
    artworkUrl: toText(entries["mpris:artUrl"]?.value) || null,
    isKnownApp: findMediaApp(sourceAppId) !== null
  };
}

async function readPlayers(): Promise<PlayerState[]> {
  const names = await call(BUS_NAME, BUS_PATH, BUS_NAME, "ListNames");
  if (!Array.isArray(names)) return [];

  const playerNames = names.filter(
    (name): name is string =>
      typeof name === "string" &&
      name.startsWith(NAME_PREFIX) &&
      name !== PROXY_PLAYER
  );
  const players = await Promise.all(playerNames.map(readPlayer));
  return players.filter((player) => player !== null);
}

const playerRank = (player: PlayerState) =>
  (player.snapshot.isPlaying ? 4 : 0) +
  (player.isKnownApp ? 2 : 0) +
  (player.busName === currentBusName ? 1 : 0);

const pickPlayer = (players: PlayerState[]) =>
  players.reduce<PlayerState | null>(
    (best, player) =>
      !best || playerRank(player) > playerRank(best) ? player : best,
    null
  );

async function downloadArtwork(url: string): Promise<Uint8Array | null> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(ARTWORK_TIMEOUT_MS)
  });
  if (!response.ok || !response.body) return null;

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  for await (const chunk of response.body) {
    totalBytes += chunk.byteLength;
    if (totalBytes > MAX_THUMBNAIL_BYTES) return null;
    chunks.push(chunk);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

async function readArtwork(artworkUrl: string): Promise<Uint8Array | null> {
  if (artworkUrl.startsWith("data:")) {
    const [, encoded] = artworkUrl.split(";base64,", 2);
    return encoded ? new Uint8Array(Buffer.from(encoded, "base64")) : null;
  }

  const url = new URL(artworkUrl);
  if (url.protocol === "https:") return downloadArtwork(artworkUrl);
  if (url.protocol !== "file:") return null;

  const path = fileURLToPath(url);
  const file = await stat(path);
  if (!file.isFile() || file.size > MAX_THUMBNAIL_BYTES) return null;
  return new Uint8Array(await readFile(path));
}

async function reportThumbnail(player: PlayerState | null) {
  if (!player) {
    lastThumbnailKey = null;
    return;
  }
  if (!player.artworkUrl || !player.isKnownApp) return;

  const { trackKey } = player.snapshot;
  if (trackKey === lastThumbnailKey || trackKey === pendingThumbnailKey) return;

  pendingThumbnailKey = trackKey;
  const bytes = await readArtwork(player.artworkUrl).catch(() => null);
  if (pendingThumbnailKey === trackKey) pendingThumbnailKey = null;

  if (!bytes || bytes.length === 0 || bytes.length > MAX_THUMBNAIL_BYTES)
    return;
  if (trackKey !== currentTrackKey) return;

  lastThumbnailKey = trackKey;
  parentPort?.postMessage({ kind: "thumbnail", trackKey, bytes }, [
    bytes.buffer as ArrayBuffer
  ]);
}

async function report() {
  const player = pickPlayer(await readPlayers());
  const snapshot = player?.snapshot ?? null;
  currentBusName = player?.busName ?? null;
  currentTrackKey = snapshot?.trackKey ?? null;

  if (hasMeaningfulChange(lastSent, snapshot)) {
    lastSent = snapshot;
    parentPort?.postMessage({ kind: "snapshot", snapshot });
  }

  void reportThumbnail(player);
}

async function runReport() {
  if (isReporting) {
    needsAnotherReport = true;
    return;
  }

  isReporting = true;
  try {
    do {
      needsAnotherReport = false;
      await report();
    } while (needsAnotherReport);
  } catch (error) {
    console.error("[Media] failed to read players", error);
  } finally {
    isReporting = false;
  }
}

const scheduleReport = () => {
  if (reportTimer) clearTimeout(reportTimer);
  reportTimer = setTimeout(() => void runReport(), REPORT_DEBOUNCE_MS);
};

bus.on("message", (message) => {
  if (message.type !== MessageType.SIGNAL) return;

  const isPlayerSignal = message.path === PLAYER_PATH;
  const isOwnerChange =
    message.sender === BUS_NAME && message.member === "NameOwnerChanged";
  if (isPlayerSignal || isOwnerChange) scheduleReport();
});

async function start() {
  for (const rule of MATCH_RULES) {
    await call(BUS_NAME, BUS_PATH, BUS_NAME, "AddMatch", "s", [rule]);
  }
  await runReport();
}

start().catch((error) => {
  console.error("[Media] could not watch players", error);
  bus.disconnect();
});
