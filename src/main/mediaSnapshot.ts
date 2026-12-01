export const REPORT_DEBOUNCE_MS = 250;
export const MAX_THUMBNAIL_BYTES = 8 * 1024 * 1024;

const SEEK_TOLERANCE_MS = 2000;

export interface MediaSnapshot {
  trackKey: string;
  sourceAppId: string;
  title: string;
  artist: string;
  album: string;
  positionMs: number;
  durationMs: number;
  isPlaying: boolean;
  startedAt: number | null;
}

export interface MediaThumbnail {
  trackKey: string;
  bytes: Uint8Array;
}

export type MediaWorkerMessage =
  | { kind: "snapshot"; snapshot: MediaSnapshot | null }
  | { kind: "thumbnail"; trackKey: string; bytes: Uint8Array };

export const hasMeaningfulChange = (
  previous: MediaSnapshot | null,
  next: MediaSnapshot | null
) => {
  if (!previous || !next) return previous !== next;

  if (
    previous.sourceAppId !== next.sourceAppId ||
    previous.title !== next.title ||
    previous.artist !== next.artist ||
    previous.durationMs !== next.durationMs ||
    previous.isPlaying !== next.isPlaying
  ) {
    return true;
  }

  if (previous.startedAt === null || next.startedAt === null) return false;

  return Math.abs(previous.startedAt - next.startedAt) > SEEK_TOLERANCE_MS;
};
