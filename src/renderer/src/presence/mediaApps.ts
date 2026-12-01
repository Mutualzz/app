export interface MediaApp {
  name: string;
  applicationId: string;
}

const COMMON_MEDIA_APPS: MediaApp[] = [
  { name: "Spotify", applicationId: "spotify" },
  { name: "Apple Music", applicationId: "apple-music" },
  { name: "TIDAL", applicationId: "tidal" },
  { name: "Deezer", applicationId: "deezer" },
  { name: "Amazon Music", applicationId: "amazon-music" },
  { name: "YouTube Music", applicationId: "youtube-music" }
];

const LINUX_MEDIA_APPS: MediaApp[] = [
  { name: "Rhythmbox", applicationId: "rhythmbox" },
  { name: "Strawberry", applicationId: "strawberry" },
  { name: "Clementine", applicationId: "clementine" },
  { name: "Elisa", applicationId: "elisa" },
  { name: "Audacious", applicationId: "audacious" },
  { name: "Lollypop", applicationId: "lollypop" },
  { name: "Amberol", applicationId: "amberol" },
  { name: "Quod Libet", applicationId: "quod-libet" },
  { name: "Tauon", applicationId: "tauon" },
  { name: "Feishin", applicationId: "feishin" }
];

const MAC_MEDIA_APPS: MediaApp[] = [
  { name: "foobar2000", applicationId: "foobar2000" }
];

const WINDOWS_MEDIA_APPS: MediaApp[] = [
  { name: "foobar2000", applicationId: "foobar2000" },
  { name: "MusicBee", applicationId: "musicbee" },
  { name: "AIMP", applicationId: "aimp" }
];

const platform = navigator.platform.toLowerCase();
const isLinux = platform.startsWith("linux");
const isMac = platform.startsWith("mac");

function platformMediaApps() {
  if (isLinux) return LINUX_MEDIA_APPS;
  return isMac ? MAC_MEDIA_APPS : WINDOWS_MEDIA_APPS;
}

export const MEDIA_APPS: MediaApp[] = [
  ...COMMON_MEDIA_APPS,
  ...platformMediaApps()
];

const LINUX_MEDIA_APP_ALIASES: MediaApp[] = [
  { name: "ncspot", applicationId: "spotify" },
  { name: "High Tide", applicationId: "tidal" },
  { name: "Cider", applicationId: "apple-music" }
];

const MEDIA_APP_MATCHES: MediaApp[] = isLinux
  ? [...MEDIA_APPS, ...LINUX_MEDIA_APP_ALIASES]
  : MEDIA_APPS;

const loggedUnknownMediaSources = new Set<string>();

function normalizeMediaName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function findMediaApp(sourceAppId: string) {
  const normalizedSource = normalizeMediaName(sourceAppId);
  const match = MEDIA_APP_MATCHES.find((candidate) =>
    normalizedSource.includes(normalizeMediaName(candidate.name))
  );
  const mediaApp = MEDIA_APPS.find(
    (candidate) => candidate.applicationId === match?.applicationId
  );

  if (!mediaApp && !loggedUnknownMediaSources.has(sourceAppId)) {
    loggedUnknownMediaSources.add(sourceAppId);
    console.debug("[Media] ignoring unknown source", sourceAppId);
  }

  return mediaApp ?? null;
}
