import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { parentPort, workerData } from "node:worker_threads";
import { findMediaApp } from "../renderer/src/presence/mediaApps";
import {
  MAX_THUMBNAIL_BYTES,
  REPORT_DEBOUNCE_MS,
  hasMeaningfulChange,
  type MediaSnapshot
} from "./mediaSnapshot";

const PERL_PATH = "/usr/bin/perl";
const MICROSECONDS_PER_MILLISECOND = 1000;
const MAX_LOGGED_ERRORS = 5;

const STREAM_SCRIPT = `
use strict;
use warnings;
use DynaLoader;

my ($library) = @ARGV;
my $streamer = $$;
my $watchdog = fork();
die "fork failed: $!\\n" unless defined $watchdog;

if ($watchdog == 0) {
  close STDOUT;
  close STDERR;
  my $chunk;
  1 while sysread(STDIN, $chunk, 1);
  kill 'TERM', $streamer;
  exit 0;
}

my $handle = DynaLoader::dl_load_file($library, 0)
  or die "failed to load $library: " . DynaLoader::dl_error() . "\\n";
my $symbol = DynaLoader::dl_find_symbol($handle, "adapter_stream")
  or die "adapter_stream not found in $library\\n";
DynaLoader::dl_install_xsub("main::adapter_stream", $symbol);
adapter_stream();
`;

interface MediaRemotePayload {
  bundleIdentifier?: string | null;
  parentApplicationBundleIdentifier?: string | null;
  playing?: boolean | null;
  title?: string | null;
  artist?: string | null;
  album?: string | null;
  durationMicros?: number | null;
  elapsedTimeMicros?: number | null;
  timestampEpochMicros?: number | null;
  artworkData?: string | null;
}

interface MediaRemoteLine {
  type: string;
  diff: boolean;
  payload: MediaRemotePayload;
}

let payload: MediaRemotePayload = {};
let lastSent: MediaSnapshot | null = null;
let lastThumbnailKey: string | null = null;
let reportTimer: ReturnType<typeof setTimeout> | null = null;

const toMilliseconds = (microseconds: number | null | undefined) =>
  Math.trunc((microseconds ?? 0) / MICROSECONDS_PER_MILLISECOND);

function readSnapshot(): MediaSnapshot | null {
  const { title } = payload;
  if (!title) return null;

  const now = Date.now();
  const sourceAppId =
    payload.parentApplicationBundleIdentifier ?? payload.bundleIdentifier ?? "";
  const artist = payload.artist ?? "";
  const album = payload.album ?? "";
  const isPlaying = payload.playing === true;
  const elapsedMs = toMilliseconds(payload.elapsedTimeMicros);
  const measuredAt = payload.timestampEpochMicros
    ? toMilliseconds(payload.timestampEpochMicros)
    : now;
  const startedAt = isPlaying ? measuredAt - elapsedMs : null;

  return {
    trackKey: [sourceAppId, title, artist, album].join("|"),
    sourceAppId,
    title,
    artist,
    album,
    positionMs: startedAt === null ? elapsedMs : now - startedAt,
    durationMs: toMilliseconds(payload.durationMicros),
    isPlaying,
    startedAt
  };
}

function reportThumbnail(snapshot: MediaSnapshot | null) {
  if (!snapshot) {
    lastThumbnailKey = null;
    return;
  }
  if (!payload.artworkData || !findMediaApp(snapshot.sourceAppId)) return;

  const { trackKey } = snapshot;
  if (trackKey === lastThumbnailKey) return;

  const bytes = new Uint8Array(Buffer.from(payload.artworkData, "base64"));
  if (bytes.length === 0 || bytes.length > MAX_THUMBNAIL_BYTES) return;

  lastThumbnailKey = trackKey;
  parentPort?.postMessage({ kind: "thumbnail", trackKey, bytes }, [
    bytes.buffer as ArrayBuffer
  ]);
}

function report() {
  const snapshot = readSnapshot();
  reportThumbnail(snapshot);

  if (!hasMeaningfulChange(lastSent, snapshot)) return;
  lastSent = snapshot;
  parentPort?.postMessage({ kind: "snapshot", snapshot });
}

function applyLine(line: string) {
  let message: MediaRemoteLine;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }
  if (message?.type !== "data" || !message.payload) return;

  payload = message.diff ? { ...payload, ...message.payload } : message.payload;

  if (reportTimer) clearTimeout(reportTimer);
  reportTimer = setTimeout(report, REPORT_DEBOUNCE_MS);
}

const { libraryPath } = workerData as { libraryPath: string };

const stream = spawn(PERL_PATH, ["-e", STREAM_SCRIPT, libraryPath], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, MEDIAREMOTEADAPTER_OPTION_micros: "1" }
});

createInterface({ input: stream.stdout }).on("line", applyLine);
let loggedErrors = 0;
createInterface({ input: stream.stderr }).on("line", (line) => {
  if (loggedErrors >= MAX_LOGGED_ERRORS) return;
  loggedErrors += 1;
  console.error("[Media] MediaRemote:", line);
});

stream.on("error", (error) => {
  console.error("[Media] could not start MediaRemote", error);
});
stream.on("exit", (code, signal) => {
  console.error("[Media] MediaRemote stopped", code ?? signal);
  stream.stdin.destroy();
});
