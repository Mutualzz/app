import { parentPort } from "node:worker_threads";
import {
  PlaybackStatus,
  SMTCMonitor,
  type MediaInfo
} from "@coooookies/windows-smtc-monitor";
import {
  MAX_THUMBNAIL_BYTES,
  REPORT_DEBOUNCE_MS,
  hasMeaningfulChange,
  type MediaSnapshot
} from "./mediaSnapshot";

const monitor = new SMTCMonitor();

let lastThumbnailKey: string | null = null;
let currentAppId: string | null = null;
const timelineUpdatedAt = new Map<string, number>();

const trackKeyOf = (session: MediaInfo) =>
  [
    session.sourceAppId,
    session.media.title,
    session.media.artist,
    session.media.albumTitle
  ].join("|");

const toSnapshot = (session: MediaInfo | null): MediaSnapshot | null => {
  if (!session || !session.media.title) return null;

  const positionMs = Math.round(session.timeline.position * 1000);
  const durationMs = Math.round(session.timeline.duration * 1000);
  const isPlaying = session.playback.playbackStatus === PlaybackStatus.PLAYING;

  return {
    trackKey: trackKeyOf(session),
    sourceAppId: session.sourceAppId,
    title: session.media.title,
    artist: session.media.artist,
    album: session.media.albumTitle,
    positionMs,
    durationMs,
    isPlaying,
    startedAt: isPlaying
      ? Math.round(
          (timelineUpdatedAt.get(session.sourceAppId) ??
            session.lastUpdatedTime) - positionMs
        )
      : null
  };
};

let lastSent: MediaSnapshot | null = null;
let reportTimer: ReturnType<typeof setTimeout> | null = null;

const reportThumbnail = (session: MediaInfo | null) => {
  if (!session || !session.media.title) {
    lastThumbnailKey = null;
    return;
  }

  const thumbnail = session.media.thumbnail;
  if (!thumbnail || thumbnail.length === 0) return;
  if (thumbnail.length > MAX_THUMBNAIL_BYTES) return;

  const trackKey = trackKeyOf(session);
  if (trackKey === lastThumbnailKey) return;
  lastThumbnailKey = trackKey;

  const bytes = new Uint8Array(thumbnail);
  parentPort?.postMessage({ kind: "thumbnail", trackKey, bytes }, [
    bytes.buffer
  ]);
};

const resolveCurrentAppId = () => {
  currentAppId = SMTCMonitor.getCurrentMediaSession()?.sourceAppId ?? null;
};

const report = () => {
  const session =
    monitor.sessions.find(
      (candidate) => candidate.sourceAppId === currentAppId
    ) ?? null;
  reportThumbnail(session);

  const snapshot = toSnapshot(session);

  if (!hasMeaningfulChange(lastSent, snapshot)) return;

  lastSent = snapshot;
  parentPort?.postMessage({ kind: "snapshot", snapshot });
};

const scheduleReport = () => {
  if (reportTimer) clearTimeout(reportTimer);

  reportTimer = setTimeout(report, REPORT_DEBOUNCE_MS);
};

const resolveAndScheduleReport = () => {
  resolveCurrentAppId();
  scheduleReport();
};

monitor.on("session-media-changed", scheduleReport);
monitor.on("session-playback-changed", scheduleReport);
monitor.on("session-timeline-changed", (sourceAppId) => {
  timelineUpdatedAt.set(sourceAppId, Date.now());
  scheduleReport();
});
monitor.on("current-session-changed", resolveAndScheduleReport);
monitor.on("session-added", resolveAndScheduleReport);
monitor.on("session-removed", (sourceAppId) => {
  timelineUpdatedAt.delete(sourceAppId);
  resolveAndScheduleReport();
});

resolveCurrentAppId();
report();
