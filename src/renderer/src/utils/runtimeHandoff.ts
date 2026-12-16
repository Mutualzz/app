import { LOCALE_STORAGE_KEY } from "@mutualzz/i18n";

type FieldKind =
  | "string"
  | "number"
  | "boolean"
  | "object"
  | "array"
  | "nullableString"
  | "nullableObject";

type JsonObject = Record<string, unknown>;

const STORE_FIELDS: Record<string, Record<string, FieldKind>> = {
  AppStore: {
    dontShowLinkWarning: "boolean",
    channelListWidth: "number",
    dmChannelListWidth: "number",
    feedSidebarWidth: "number",
    confirmDeletes: "boolean",
    badgeColor: "string",
    voiceChatWidth: "number",
    dmCallViewHeight: "number",
    dmCallVideoHeight: "number",
    callPlayerCorner: "string",
    keyboardShortcuts: "object",
    overlaySettings: "object",
    voiceShortcutsWorkEverywhere: "boolean",
    onboardingSpaceId: "nullableString"
  },
  AccountSettingsStore: {
    spellcheckEnabled: "boolean",
    voiceInputMode: "string",
    voiceInputSensitivity: "number",
    voiceInputSensitivityAuto: "boolean",
    noiseSuppression: "boolean",
    noiseSuppressionQuality: "string",
    microphoneVolume: "number",
    speakerVolume: "number",
    pushToTalkKey: "string",
    screenShareIncludeAudio: "boolean",
    screenShareQuality: "string",
    idleThresholdMs: "number",
    shareRpcPresence: "boolean",
    shareMusicActivity: "boolean",
    disabledMusicApps: "array"
  },
  SpaceStore: {
    mostRecentSpaceId: "nullableString",
    sidebarTabBySpace: "object"
  },
  ChannelStore: {
    collapsedCategories: "object"
  },
  NavigationStore: {
    lastRoute: "nullableString"
  },
  CustomStatusStore: {
    text: "string",
    emoji: "nullableObject",
    enabled: "boolean",
    syncLyrics: "boolean",
    scheduledCustomStatus: "nullableObject"
  },
  SoundStore: {
    enabled: "boolean",
    toggles: "object"
  },
  DesktopNotificationStore: {
    enabled: "boolean"
  },
  VoiceStore: {
    currentInputDeviceId: "string",
    currentOutputDeviceId: "string",
    currentCameraDeviceId: "string"
  }
};

const RAW_JSON_KEYS: Record<string, FieldKind> = {
  "mutualzz.gamePreferences": "object",
  "mutualzz.customGameCatalog": "array",
  RecentEmojiStore: "array",
  "mz-recent-colors": "array",
  "inbox:mentionFilters": "object"
};

const DRAFT_STORE_KEY = "DraftStore";
const PROFILE_MUSIC_VOLUME_KEY = "mutualzz.profile-music-volume";
const SYSTEM_LOCALE = "system";
const DEVICE_IDS_THAT_CARRY_OVER = new Set(["default", "communications"]);
const HANDOFF_VALUES_BUDGET_BYTES = 1_800_000;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function matchesKind(value: unknown, kind: FieldKind): boolean {
  switch (kind) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "object":
      return isJsonObject(value);
    case "array":
      return Array.isArray(value);
    case "nullableString":
      return value === null || typeof value === "string";
    case "nullableObject":
      return value === null || isJsonObject(value);
  }
}

function readStoredJson(key: string): unknown {
  const raw = localStorage.getItem(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function pickFields(source: JsonObject, fields: Record<string, FieldKind>) {
  const picked: JsonObject = {};
  for (const [field, kind] of Object.entries(fields)) {
    if (field in source && matchesKind(source[field], kind)) {
      picked[field] = source[field];
    }
  }
  return picked;
}

function keepSharedDeviceIds(storeName: string, picked: JsonObject) {
  if (storeName !== "VoiceStore") return;
  for (const [field, deviceId] of Object.entries(picked)) {
    if (!DEVICE_IDS_THAT_CARRY_OVER.has(String(deviceId))) delete picked[field];
  }
}

function pairsToObject(value: unknown): JsonObject {
  const result: JsonObject = {};
  if (!Array.isArray(value)) return result;
  for (const entry of value) {
    if (Array.isArray(entry) && typeof entry[0] === "string") {
      result[entry[0]] = entry[1];
    }
  }
  return result;
}

function textOnlyMessageDraft(draft: unknown) {
  if (!isJsonObject(draft)) return null;
  const content = typeof draft.content === "string" ? draft.content : "";
  const stickerIds = Array.isArray(draft.stickerIds)
    ? draft.stickerIds.filter((stickerId) => typeof stickerId === "string")
    : [];
  if (!content && stickerIds.length === 0) return null;
  return { content, stickerIds };
}

function objectEntriesOnly(source: JsonObject): JsonObject {
  return Object.fromEntries(
    Object.entries(source).filter(([, value]) => isJsonObject(value))
  );
}

function exportDrafts(): JsonObject | null {
  const stored = readStoredJson(DRAFT_STORE_KEY);
  if (!isJsonObject(stored)) return null;
  const messages: JsonObject = {};
  for (const [key, draft] of Object.entries(pairsToObject(stored.messages))) {
    const textDraft = textOnlyMessageDraft(draft);
    if (textDraft) messages[key] = textDraft;
  }
  return {
    messages,
    themes: objectEntriesOnly(pairsToObject(stored.themes)),
    avatars: objectEntriesOnly(pairsToObject(stored.avatars))
  };
}

export function exportRuntimeHandoff(): JsonObject {
  const values: JsonObject = {};

  for (const [storeName, fields] of Object.entries(STORE_FIELDS)) {
    const stored = readStoredJson(storeName);
    if (!isJsonObject(stored)) continue;
    const picked = pickFields(stored, fields);
    keepSharedDeviceIds(storeName, picked);
    if (Object.keys(picked).length > 0) values[storeName] = picked;
  }

  const drafts = exportDrafts();
  if (drafts) values[DRAFT_STORE_KEY] = drafts;

  values[LOCALE_STORAGE_KEY] =
    localStorage.getItem(LOCALE_STORAGE_KEY) ?? SYSTEM_LOCALE;

  const musicVolume = Number(localStorage.getItem(PROFILE_MUSIC_VOLUME_KEY));
  if (
    localStorage.getItem(PROFILE_MUSIC_VOLUME_KEY) !== null &&
    Number.isFinite(musicVolume)
  ) {
    values[PROFILE_MUSIC_VOLUME_KEY] = musicVolume;
  }

  for (const [key, kind] of Object.entries(RAW_JSON_KEYS)) {
    const stored = readStoredJson(key);
    if (stored !== undefined && matchesKind(stored, kind)) values[key] = stored;
  }

  if (
    new Blob([JSON.stringify(values)]).size > HANDOFF_VALUES_BUDGET_BYTES &&
    drafts
  ) {
    drafts.avatars = {};
  }

  return values;
}

function mergeDraftPairs(
  storedPairs: unknown,
  incoming: JsonObject,
  toStored: (value: unknown) => unknown
) {
  const merged = pairsToObject(storedPairs);
  for (const [key, value] of Object.entries(incoming)) {
    const storedValue = toStored(value);
    if (storedValue !== null) merged[key] = storedValue;
  }
  return Object.entries(merged);
}

function importDrafts(incoming: unknown) {
  if (!isJsonObject(incoming)) return;
  const stored = readStoredJson(DRAFT_STORE_KEY);
  const current = isJsonObject(stored) ? stored : {};
  const messages = isJsonObject(incoming.messages) ? incoming.messages : {};
  const themes = isJsonObject(incoming.themes) ? incoming.themes : {};
  const avatars = isJsonObject(incoming.avatars) ? incoming.avatars : {};
  const keepObject = (value: unknown) => (isJsonObject(value) ? value : null);
  localStorage.setItem(
    DRAFT_STORE_KEY,
    JSON.stringify({
      ...current,
      messages: mergeDraftPairs(current.messages, messages, (draft) => {
        const textDraft = textOnlyMessageDraft(draft);
        return textDraft ? { ...textDraft, attachmentIds: [] } : null;
      }),
      themes: mergeDraftPairs(current.themes, themes, keepObject),
      avatars: mergeDraftPairs(current.avatars, avatars, keepObject)
    })
  );
}

export function importRuntimeHandoff(values: unknown) {
  if (!isJsonObject(values)) return;

  for (const [storeName, fields] of Object.entries(STORE_FIELDS)) {
    const incoming = values[storeName];
    if (!isJsonObject(incoming)) continue;
    const picked = pickFields(incoming, fields);
    keepSharedDeviceIds(storeName, picked);
    if (Object.keys(picked).length === 0) continue;
    const stored = readStoredJson(storeName);
    localStorage.setItem(
      storeName,
      JSON.stringify({ ...(isJsonObject(stored) ? stored : {}), ...picked })
    );
  }

  importDrafts(values[DRAFT_STORE_KEY]);

  const locale = values[LOCALE_STORAGE_KEY];
  if (locale === SYSTEM_LOCALE) localStorage.removeItem(LOCALE_STORAGE_KEY);
  else if (typeof locale === "string") {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }

  const musicVolume = values[PROFILE_MUSIC_VOLUME_KEY];
  if (matchesKind(musicVolume, "number")) {
    localStorage.setItem(PROFILE_MUSIC_VOLUME_KEY, String(musicVolume));
  }

  for (const [key, kind] of Object.entries(RAW_JSON_KEYS)) {
    if (matchesKind(values[key], kind)) {
      localStorage.setItem(key, JSON.stringify(values[key]));
    }
  }
}
