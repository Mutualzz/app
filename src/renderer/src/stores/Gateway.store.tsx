import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Logger } from "@mutualzz/logger";
import { BitField, userFlags } from "@mutualzz/bitfield";
import {
  type APIChannel,
  type APIForum,
  type GatewayThreadMembersUpdatePayload,
  type APISpaceEvent,
  type GatewayInteractionAutocompletePayload,
  type GatewaySpaceCommandsUpdatePayload,
  type GatewayUserCommandsUpdatePayload,
  type GatewayInteractionDeferredPayload,
  type GatewayInteractionModalCreatePayload,
  type GatewayInteractionSuccessPayload,
  type GatewaySpaceEventDeletePayload,
  type GatewaySpaceEventUserPayload,
  type APIExpression,
  type VoiceChannelEffectSendPayload,
  type APIInvite,
  type APIMemberRole,
  type APIMessage,
  type APIMessageReactionEvent,
  type APIMessageReactionRemoveAllEvent,
  type APIMessageReactionRemoveEmojiEvent,
  type APIMessageReactionRemoveEvent,
  type APIPost,
  type APIPostComment,
  type APIPrivateUser,
  type APIRelationship,
  type APIRole,
  type APISpace,
  type APIPartnerApplication,
  type APIReport,
  type APIStaffAction,
  type APIStaffApplication,
  type APIStaffNote,
  type APIStaffSpace,
  type APISpaceBan,
  type APISpaceMember,
  type APISpaceMemberProfileUpdateEvent,
  type APIUser,
  type APIUserProfile,
  type APIUserSettings,
  type APIReadState,
  type APISpaceNotificationSettings,
  type APISpaceChannelFollows,
  ChannelType,
  GatewayCloseCodes,
  GatewayDispatchEvents,
  GatewayOpcodes,
  type APITheme,
  type APICosmetic,
  type GatewayReadyPayload,
  type PresenceActivity,
  type CustomStatusSchedule,
  type PresenceActivityEmoji,
  type PresenceSchedule,
  type PresenceStatus,
  type Snowflake,
  type APICall,
  type VoiceState as APIVoiceState,
  type APIMessageBookmark,
  type APIMessageBookmarkWithMessage,
  type APIMessageReminder,
  type APIMessageReminderWithMessage,
  type APIScheduledMessage,
  type APINotification,
  type DiscordImportProgressPayload,
  type OnboardingStep
} from "@mutualzz/types";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { USER_APPS_QUERY_KEY } from "@hooks/useUserApps";
import {
  type Codec,
  createCodec,
  type Encoding,
  type LyricsResult
} from "@mutualzz/client";
import {
  type Compression,
  type Compressor,
  createCompressor
} from "@mutualzz/client";
import { makeAutoObservable, when } from "mobx";
import type { AppStore } from "./App.store";
import type {
  BridgeAdvancementDetails,
  BridgePrisonDetails
} from "./BridgeChat.store";
import type { BridgeServerSettings } from "@components/SpaceSettings/pages/general/minecraftBridge/types";
import {
  spaceNotificationText,
  childSafetyAlertText,
  safetyNotificationText,
  cosmeticRemovedText,
  spaceEventStartedText,
  themeFontRemovedText
} from "@components/NotificationCenter/spaceNotificationText";
import type { StaffQueueCounts } from "@components/Staff/staffQueues";
import {
  buildDesktopPresenceFromProcesses,
  ensureRemoteGameCatalog,
  type PresenceUpdateDraft
} from "../presence/gamePresence";
import { normalizeRpcActivities } from "../presence/rpcActivities";
import { normalizeJSON } from "@mutualzz/client";
import { forumQueryKey } from "@utils/forums";
import {
  applySpaceEventInterest,
  removeSpaceEventFromCache,
  upsertSpaceEventInCache
} from "@components/SpaceEvents/spaceEvents.utils";
import { threadMembersQueryKey } from "@utils/threads";
import { isElectron } from "@utils/index";
import { toast } from "react-toastify";
import { MessageToast } from "@components/Toast/MessageToast"; // We have to create our own GatewayStatus "enum" to avoid issues with SSR
import i18n from "@i18n";
import type { Message } from "@stores/objects/Message";
import { plainMessagePreview } from "@utils/plainMessagePreview";
import { channelLocationLabel } from "@utils/channelLocationLabel";
import {
  clearMentionCaches,
  insertMentionIntoCaches,
  type MentionKind,
  type MentionsPage,
  removeMentionFromCaches
} from "@components/NotificationCenter/mentionsCache";
import { type Channel } from "./objects/Channel";
import {
  inventoryQueryKey,
  type BridgeInventory
} from "@hooks/useBridgeInventory";
import { type BridgeServerStatus } from "@components/Views/BridgeServerCard";
import {
  applyEditUpdates,
  type InventoryEditAck,
  type InventoryEdit,
  inventoryEditsQueryKey,
  EMPTY_EDITS,
  type InventoryEditsState
} from "@hooks/useInventoryEdits";
import {
  type InventoryEditOp,
  MAX_MEMBER_LIST_WINDOW_CHUNKS
} from "@mutualzz/validators";
import type { MemberListWindowPayload } from "@stores/SpaceMemberWindow.store";
import type { FetchedSpaceMember } from "@stores/SpaceMember.store";
import { notifyManager } from "@tanstack/react-query";
import { resolveMediaArtworkUrl } from "@presence/mediaArtwork";
import { findMediaApp } from "@presence/mediaApps";
import {
  resolveOverlayAvatarUrl,
  sendOverlayToast,
  shouldSendOverlayToast
} from "@utils/overlay";
import { recordIncomingFlight } from "@utils/sendFlight";

// We have to create our own GatewayStatus "enum" to avoid issues with SSR
// since WebSocket is not available in the server environment.
export const GatewayStatus = {
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3
} as const;

type GatewayAck<Data = object> =
  | ({ ok: true } & Data)
  | { ok: false; message?: string };

export type GatewayStatus = (typeof GatewayStatus)[keyof typeof GatewayStatus];

export interface DiscordImportResult {
  space: APISpace;
  inviteCode: string | null;
  importedExpressionCount: number;
  skippedExpressionCount: number;
}

export interface DiscordImportSelection {
  channelIds: string[];
  roleIds: string[];
  emojiIds: string[];
  stickerIds: string[];
}

const RECONNECT_TIMEOUT = 5000;
const RECONNECT_MAX_TIMEOUT = 30_000;
const RESUME_STORAGE_KEY = "mutualzz:gateway:resume";
const RESUME_MAX_AGE_MS = 110_000;
const FOREGROUND_DEBOUNCE_MS = 1000;
const FOREGROUND_FRESH_MS = 15_000;

const ACTIVITY_TYPE_ORDER: Record<string, number> = {
  playing: 0,
  listening: 1
};

function mergeActivities(opts: {
  processActivities: PresenceActivity[];
  rpcActivities: PresenceActivity[];
  mediaActivity: PresenceActivity | null;
  customActivity: PresenceActivity | null;
  previousActivities: PresenceActivity[];
}): PresenceActivity[] {
  const previousByKey = new Map<string, PresenceActivity>();
  for (const activity of opts.previousActivities) {
    if (activity.type === "custom") continue;
    const key = activity.applicationId
      ? `id:${activity.applicationId.toLowerCase()}`
      : `name:${(activity.name ?? "").toLowerCase()}`;
    previousByKey.set(key, activity);
  }

  const games = new Map<string, PresenceActivity>();

  const upsert = (act: PresenceActivity) => {
    const key = act.applicationId
      ? `id:${act.applicationId.toLowerCase()}`
      : `name:${(act.name ?? "").toLowerCase()}`;
    const prev = previousByKey.get(key) ?? games.get(key);
    games.set(key, {
      ...act,
      applicationId: act.applicationId ?? prev?.applicationId,
      url: act.url ?? prev?.url,
      assets: act.assets ?? prev?.assets,
      timestamps: act.timestamps ?? prev?.timestamps ?? { start: Date.now() }
    });
  };

  for (const act of opts.processActivities) upsert(act);
  for (const act of opts.rpcActivities) upsert(act);
  if (opts.mediaActivity) upsert(opts.mediaActivity);
  const sortedGames = [...games.values()].sort(
    (first, second) =>
      (ACTIVITY_TYPE_ORDER[first.type] ?? 99) -
        (ACTIVITY_TYPE_ORDER[second.type] ?? 99) ||
      (second.timestamps?.start ?? 0) - (first.timestamps?.start ?? 0)
  );

  const out: PresenceActivity[] = [];
  if (opts.customActivity) out.push(opts.customActivity);
  out.push(...sortedGames);
  return out.slice(0, 5);
}

async function loadRpcActivities(): Promise<PresenceActivity[]> {
  if (!window.api?.presence?.getRpcActivities) return [];
  try {
    const raw = await window.api.presence.getRpcActivities();
    return await normalizeRpcActivities(raw ?? []);
  } catch {
    return [];
  }
}

async function loadMediaActivity(
  disabledMusicApps: string[],
  syncLyrics: boolean,
  resolveArtwork: (trackKey: string) => string | null
): Promise<PresenceActivity | null> {
  if (!window.api?.presence?.getMedia) return null;

  try {
    const media = await window.api.presence.getMedia();
    if (!media || !media.isPlaying || media.startedAt === null) return null;

    const knownApp = findMediaApp(media.sourceAppId);
    if (!knownApp || disabledMusicApps.includes(knownApp.applicationId)) {
      return null;
    }

    const artworkUrl = resolveArtwork(media.trackKey);

    return {
      type: "listening",
      name: knownApp.name,
      applicationId: knownApp.applicationId,
      details: media.title,
      state: media.artist,
      assets: artworkUrl ? { largeImageUrl: artworkUrl } : {},
      ...(syncLyrics ? { syncLyrics: true } : {}),
      timestamps:
        media.durationMs > 0
          ? { start: media.startedAt, end: media.startedAt + media.durationMs }
          : { start: media.startedAt }
    };
  } catch {
    return null;
  }
}

function stableStringify(value: unknown) {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

export class GatewayStore {
  public readyState: GatewayStatus = GatewayStatus.CLOSED;
  public isSessionReady = false;
  public events: { t: string; d: any; s: number }[] = [];
  private socket: WebSocket | null = null;
  private readonly logger = new Logger({ tag: "GatewayStore" });
  private sessionId: string | null = null;
  private sequence = 0;
  private heartbeatInterval: number | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private initialHeartbeatTimeout: ReturnType<typeof setTimeout> | null = null;
  private heartbeatAck = true;
  private url?: string;
  private encoding: Encoding =
    isElectron && !import.meta.env.DEV ? "etf" : "json";
  private compress: Compression = import.meta.env.DEV ? "none" : "zlib-stream";
  private codec!: Codec;
  private compressor!: Compressor;
  private connectionStartTime?: number;
  private identifyStartTime?: number;
  private reconnectTimeout = 0;
  private reconnecting = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly dispatchHandlers = new Map<
    string,
    (...args: any[]) => any
  >();
  private presenceLoopInterval: number | null = null;
  private presenceBuildSequence = 0;
  private rpcUpdatedUnsub: (() => void) | null = null;
  private mediaUpdatedUnsub: (() => void) | null = null;
  private lastPresenceHash: string | null = null;
  private memberListWindows = new Map<
    string,
    { channelId: string; chunks: number[] }
  >();
  private manualDisconnect = false;
  private subscribedUserIds = new Set<string>();
  private subscribedUserRefCounts = new Map<string, number>();
  private resolvingChannels = new Map<
    Snowflake,
    Promise<Channel | undefined>
  >();
  private visibilityHandler: (() => void) | null = null;
  private focusHandler: (() => void) | null = null;
  private foregroundProbeTimer: ReturnType<typeof setTimeout> | null = null;
  private foregroundProbeResolve: ((acked: boolean) => void) | null = null;
  private foregroundHandling = false;
  private lastForegroundAt = 0;
  private lastInboundAt = 0;
  private connectionGeneration = 0;
  private backgroundPresenceStatus: PresenceStatus | null = null;
  private sendChain: Promise<void> = Promise.resolve();

  private inventorySubscriptionCounts = new Map<string, number>();
  private pendingRequests = new Map<
    string,
    {
      resolve: (ack: GatewayAck) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  private discordImportProgressListeners = new Map<
    string,
    (progress: DiscordImportProgressPayload) => void
  >();

  constructor(private readonly app: AppStore) {
    makeAutoObservable<GatewayStore, "memberListWindows">(
      this,
      { memberListWindows: false },
      { autoBind: true }
    );
    this.app.presence.onScheduledStatusExpire =
      this.handleScheduledStatusExpired;
    this.app.customStatus.onScheduledCustomStatusExpire =
      this.handleScheduledCustomStatusExpired;
    this.restoreResumeState();
    this.bindLifecycleHandlers();
  }

  get currentSessionId() {
    return this.sessionId;
  }

  private restoreResumeState() {
    try {
      const raw = localStorage.getItem(RESUME_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        sessionId?: string;
        sequence?: number;
        savedAt?: number;
      };
      if (
        !parsed.sessionId ||
        typeof parsed.sequence !== "number" ||
        typeof parsed.savedAt !== "number"
      ) {
        localStorage.removeItem(RESUME_STORAGE_KEY);
        return;
      }
      if (Date.now() - parsed.savedAt > RESUME_MAX_AGE_MS) {
        localStorage.removeItem(RESUME_STORAGE_KEY);
        return;
      }
      this.sessionId = parsed.sessionId;
      this.sequence = parsed.sequence;
    } catch {
      localStorage.removeItem(RESUME_STORAGE_KEY);
    }
  }

  private persistResumeState() {
    if (!this.sessionId) {
      localStorage.removeItem(RESUME_STORAGE_KEY);
      return;
    }
    try {
      localStorage.setItem(
        RESUME_STORAGE_KEY,
        JSON.stringify({
          sessionId: this.sessionId,
          sequence: this.sequence,
          savedAt: Date.now()
        })
      );
    } catch {
      // ignore
    }
  }

  private clearResumeState() {
    localStorage.removeItem(RESUME_STORAGE_KEY);
  }

  private bindLifecycleHandlers() {
    if (typeof document === "undefined") return;

    this.visibilityHandler = () => {
      if (document.visibilityState === "hidden") {
        this.persistResumeState();
        const userId = this.app.account?.id;
        if (
          userId &&
          this.readyState === GatewayStatus.OPEN &&
          !this.backgroundPresenceStatus
        ) {
          const current = this.app.presence.get(userId)?.status ?? "online";
          if (
            current !== "idle" &&
            current !== "offline" &&
            current !== "invisible" &&
            current !== "dnd"
          ) {
            this.backgroundPresenceStatus = current;
            this.setStatus("idle");
          }
        }
        return;
      }

      if (document.visibilityState === "visible") {
        if (this.backgroundPresenceStatus) {
          this.setStatus(this.backgroundPresenceStatus);
          this.backgroundPresenceStatus = null;
        }
        void this.handleForeground();
      }
    };

    this.focusHandler = () => {
      void this.handleForeground();
    };

    document.addEventListener("visibilitychange", this.visibilityHandler);
    window.addEventListener("focus", this.focusHandler);
  }

  private clearForegroundProbe() {
    if (this.foregroundProbeTimer) {
      clearTimeout(this.foregroundProbeTimer);
      this.foregroundProbeTimer = null;
    }
    const done = this.foregroundProbeResolve;
    this.foregroundProbeResolve = null;
    done?.(false);
  }

  private teardownSocket(reason = "reconnect") {
    this.stopHeartbeat();
    this.clearForegroundProbe();

    if (!this.socket) {
      this.readyState = GatewayStatus.CLOSED;
      return;
    }

    const socket = this.socket;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;

    try {
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close(4000, reason);
      }
    } catch {
      // ignore
    }

    this.socket = null;
    this.readyState = GatewayStatus.CLOSED;
  }

  private clearReconnect = () => {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnecting = false;
  };

  private forceReconnect(reason: string) {
    if (!this.app.token) return;

    this.logger.debug(`[Foreground] Forcing gateway reconnect (${reason})`);
    this.markGatewayUnavailable();
    this.clearReconnect();
    this.reconnectTimeout = RECONNECT_TIMEOUT;
    this.teardownSocket(reason);
    void this.connect(this.url).catch((error) => {
      this.logger.error("Foreground reconnect failed", error);
      this.readyState = GatewayStatus.CLOSED;
      this.startReconnect();
    });
  }

  private probeConnection(timeoutMs: number) {
    return new Promise<boolean>((resolve) => {
      if (
        !this.socket ||
        this.socket.readyState !== WebSocket.OPEN ||
        this.readyState !== GatewayStatus.OPEN
      ) {
        resolve(false);
        return;
      }

      this.clearForegroundProbe();
      this.foregroundProbeResolve = resolve;
      this.heartbeatAck = false;
      const startedAt = Date.now();
      this.sendHeartbeat();

      this.foregroundProbeTimer = setTimeout(() => {
        this.foregroundProbeTimer = null;
        const done = this.foregroundProbeResolve;
        this.foregroundProbeResolve = null;
        done?.(this.heartbeatAck || this.lastInboundAt >= startedAt);
      }, timeoutMs);
    });
  }

  private async handleForeground() {
    if (!this.app.token || !this.app.gatewayAllowed) return;
    if (this.foregroundHandling) return;

    const now = Date.now();
    if (now - this.lastForegroundAt < FOREGROUND_DEBOUNCE_MS) return;
    this.lastForegroundAt = now;

    this.foregroundHandling = true;
    try {
      if (this.readyState === GatewayStatus.CONNECTING) return;

      const socketOpen =
        !!this.socket &&
        this.socket.readyState === WebSocket.OPEN &&
        this.readyState === GatewayStatus.OPEN;

      if (!socketOpen) {
        this.forceReconnect("foreground:not-open");
        return;
      }

      if (Date.now() - this.lastInboundAt < FOREGROUND_FRESH_MS) return;

      this.stopHeartbeat();
      const probeTimeout = Math.min(this.heartbeatInterval ?? 30_000, 10_000);
      const acked = await this.probeConnection(probeTimeout);

      if (!acked) {
        this.forceReconnect("foreground:no-ack");
        return;
      }

      this.heartbeatAck = true;
      this.startHeartbeat();
    } finally {
      this.foregroundHandling = false;
    }
  }

  requestSpaceMembers(
    spaceId: string | null,
    filter:
      | { userIds: string[] }
      | { query: string; limit?: number }
      | { roleId: string; limit?: number }
  ) {
    return this.request<{
      spaceId: string | null;
      members: FetchedSpaceMember[];
      notFound: string[];
    }>(GatewayOpcodes.RequestSpaceMembers, {
      ...(spaceId ? { spaceId } : {}),
      ...filter
    });
  }

  subscribeMemberList(spaceId: string, channelId: string, chunks: number[]) {
    if (!spaceId || !channelId) return;

    const normalizedChunks = [...new Set(chunks)]
      .filter((chunk) => Number.isInteger(chunk) && chunk >= 0)
      .sort((left, right) => left - right)
      .slice(0, MAX_MEMBER_LIST_WINDOW_CHUNKS);
    if (!normalizedChunks.length) return;

    const current = this.memberListWindows.get(spaceId);
    if (
      current?.channelId === channelId &&
      current.chunks.join(",") === normalizedChunks.join(",")
    )
      return;

    this.memberListWindows.set(spaceId, {
      channelId,
      chunks: normalizedChunks
    });
    this.sendMemberListWindow(spaceId);
  }

  unsubscribeMemberList(spaceId: string) {
    const current = this.memberListWindows.get(spaceId);
    if (!current) return;

    this.memberListWindows.delete(spaceId);
    this.app.spaces.get(spaceId)?.clearMemberListWindow();
    this.send({
      op: GatewayOpcodes.LazyRequest,
      d: { spaceId, channelId: current.channelId, chunks: [] }
    });
  }

  private sendMemberListWindow(spaceId: string) {
    const window = this.memberListWindows.get(spaceId);
    if (!window) return;

    this.send({
      op: GatewayOpcodes.LazyRequest,
      d: { spaceId, channelId: window.channelId, chunks: window.chunks }
    });
  }

  private resubscribeMemberLists() {
    for (const spaceId of [...this.memberListWindows.keys()]) {
      if (!this.app.spaces.get(spaceId)) {
        this.memberListWindows.delete(spaceId);
        continue;
      }
      this.sendMemberListWindow(spaceId);
    }
  }

  async connect(url: string = import.meta.env.VITE_WS_URL) {
    if (this.app.updateRequired) return;

    if (!this.url) {
      const newUrl = new URL(url);
      newUrl.searchParams.set("encoding", this.encoding);
      newUrl.searchParams.set("compress", this.compress);
      this.url = newUrl.href;
    }

    const connectionId = ++this.connectionGeneration;
    this.logger.debug(`[Connect] Gateway URL ${this.url}`);
    this.connectionStartTime = Date.now();
    this.manualDisconnect = false;
    this.readyState = GatewayStatus.CONNECTING;

    const [codec, compressor] = await Promise.all([
      createCodec(this.encoding),
      createCompressor(this.compress)
    ]);

    if (connectionId !== this.connectionGeneration) return;

    this.codec = codec;
    this.compressor = compressor;
    this.teardownSocket();
    this.socket = new WebSocket(this.url);
    this.socket.binaryType = "arraybuffer";
    this.readyState = GatewayStatus.CONNECTING;
    this.setupListeners();
    this.setupDispatchHandlers();
  }

  async disconnect(code?: number, reason?: string) {
    this.clearReconnect();
    this.clearForegroundProbe();

    if (!this.socket) return;

    if (this.app.voice.hasActiveVoiceTarget) {
      await this.app.voice.leave();
    } else {
      this.app.voice.reset();
    }

    this.readyState = GatewayStatus.CLOSING;
    this.logger.debug(`[Disconnect] ${this.url}`);
    this.manualDisconnect = true;
    this.clearResumeState();
    this.socket.close(code, reason);
  }

  startReconnect() {
    if (this.reconnecting) return;

    this.reconnecting = true;
    const baseDelay = this.reconnectTimeout || RECONNECT_TIMEOUT;
    const delay = baseDelay * (0.5 + Math.random());
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnecting = false;
      this.logger.debug(`[Reconnect] ${this.url}`);
      void this.connect(this.url).catch((error) => {
        this.logger.error("Reconnect failed", error);
        this.readyState = GatewayStatus.CLOSED;
        this.reconnectTimeout = Math.min(
          RECONNECT_MAX_TIMEOUT,
          (this.reconnectTimeout || RECONNECT_TIMEOUT) * 2
        );
        this.startReconnect();
      });
    }, delay);
  }

  onChannelOpen = (spaceId: string, channelId: string) => {
    if (this.memberListWindows.get(spaceId)?.channelId === channelId) return;
    this.subscribeMemberList(spaceId, channelId, [0]);
  };

  sendPresenceUpdate(
    presence: PresenceUpdateDraft,
    opts?: { persist?: boolean }
  ) {
    this.send({
      op: GatewayOpcodes.PresenceUpdate,
      d: { presence, persist: !!opts?.persist }
    });
  }

  setStatus(status: PresenceStatus, opts?: { persist?: boolean }) {
    const userId = this.app.account?.id;
    if (!userId) return;

    const prev = this.app.presence.get(userId);

    this.app.presence.upsert(userId, {
      ...(prev ?? { activities: [] }),
      status,
      device: isElectron ? "desktop" : "web",
      updatedAt: Date.now()
    });

    this.sendPresenceUpdate(
      {
        status,
        device: isElectron ? "desktop" : "web",
        activities: isElectron
          ? (prev?.activities ?? [])
          : (prev?.activities?.filter((a) => a.type === "custom") ?? [])
      },
      { persist: Boolean(opts?.persist) }
    );
  }

  setCustomStatus(
    text: string,
    opts?: { persist?: boolean; emoji?: PresenceActivityEmoji | null }
  ) {
    this.app.customStatus.set(text, opts?.emoji);

    const userId = this.app.account?.id;
    if (!userId) return;

    this.pushCustomStatusPresenceUpdate({ persist: Boolean(opts?.persist) });
  }

  clearCustomStatus() {
    this.app.customStatus.clear();
    this.clearScheduledCustomStatus();
    this.pushCustomStatusPresenceUpdate({ persist: true });
  }

  scheduleCustomStatus(opts: {
    text: string;
    emoji?: PresenceActivityEmoji | null;
    durationMs: number;
  }) {
    this.send({
      op: GatewayOpcodes.CustomStatusScheduleSet,
      d: {
        text: opts.text,
        emoji: opts.emoji ?? null,
        durationMs: opts.durationMs
      }
    });
  }

  clearScheduledCustomStatus() {
    this.send({
      op: GatewayOpcodes.CustomStatusScheduleClear,
      d: {}
    });
  }

  private pushCustomStatusPresenceUpdate(opts?: { persist?: boolean }) {
    const userId = this.app.account?.id;
    if (!userId) return;

    if (!isElectron) {
      this.refreshPresenceActivities(opts);
      return;
    }

    const customActivity = this.app.customStatus.activity;
    const status = this.getEffectiveStatus();
    const prev = this.app.presence.get(userId);
    const shareActivity = this.app.settings?.shareActivity !== false;

    const activities = customActivity
      ? [
          customActivity,
          ...(shareActivity
            ? (prev?.activities?.filter((a) => a.type !== "custom") ?? [])
            : [])
        ]
      : shareActivity
        ? (prev?.activities?.filter((a) => a.type !== "custom") ?? [])
        : [];

    const draft: PresenceUpdateDraft = {
      status,
      device: "desktop",
      activities
    };

    this.lastPresenceHash = null;
    this.sendPresenceUpdate(draft, opts);
  }

  private handleScheduledCustomStatusExpired = (
    schedule: CustomStatusSchedule
  ) => {
    const userId = this.app.account?.id;
    if (!userId) return;

    const revertTo = schedule.revertTo;
    if (revertTo) this.app.customStatus.setSnapshot(revertTo);
    else this.app.customStatus.clear();

    this.lastPresenceHash = null;
    this.clearScheduledCustomStatus();

    if (!this.socket || this.readyState !== GatewayStatus.OPEN) return;

    this.pushCustomStatusPresenceUpdate();
  };

  scheduleStatus(opts: { status: PresenceStatus; durationMs: number }) {
    this.send({
      op: GatewayOpcodes.PresenceScheduleSet,
      d: {
        status: opts.status,
        durationMs: opts.durationMs
      }
    });
  }

  clearScheduledStatus() {
    this.send({
      op: GatewayOpcodes.PresenceScheduleClear,
      d: {}
    });
  }

  refreshPresenceActivities(opts?: { persist?: boolean }) {
    this.lastPresenceHash = null;
    if (!this.socket || this.readyState !== GatewayStatus.OPEN) return;
    if (!this.app.account?.id) return;

    void (async () => {
      const buildId = ++this.presenceBuildSequence;
      const shareActivity = this.app.settings?.shareActivity !== false;
      const shareRpcPresence = this.app.settings?.shareRpcPresence !== false;
      const previousActivities =
        this.app.presence.get(this.app.account!.id)?.activities ?? [];

      if (isElectron) {
        const [baseDraft, rpcActivities, mediaActivity] = await Promise.all([
          buildDesktopPresenceFromProcesses(),
          shareActivity && shareRpcPresence
            ? loadRpcActivities()
            : Promise.resolve([]),
          shareActivity && this.app.settings?.shareMusicActivity !== false
            ? loadMediaActivity(
                this.app.settings?.disabledMusicApps ?? [],
                this.app.customStatus.syncLyrics,
                this.resolveMediaArtwork
              )
            : Promise.resolve(null)
        ]);
        if (buildId !== this.presenceBuildSequence) return;
        const draft: PresenceUpdateDraft = {
          ...baseDraft,
          device: "desktop",
          activities: mergeActivities({
            processActivities: shareActivity
              ? (baseDraft.activities ?? [])
              : [],
            rpcActivities:
              shareActivity && shareRpcPresence ? rpcActivities : [],
            mediaActivity: shareActivity ? mediaActivity : null,
            customActivity: this.app.customStatus.activity,
            previousActivities: shareActivity ? previousActivities : []
          }),
          status: this.getEffectiveStatus()
        };
        this.lastPresenceHash = stableStringify(draft);
        this.sendPresenceUpdate(draft, opts);
        return;
      }

      const draft: PresenceUpdateDraft = {
        status: this.getEffectiveStatus(),
        device: "web",
        activities: mergeActivities({
          processActivities: [],
          rpcActivities: [],
          mediaActivity: null,
          customActivity: this.app.customStatus.activity,
          previousActivities: shareActivity ? previousActivities : []
        })
      };
      this.lastPresenceHash = stableStringify(draft);
      this.sendPresenceUpdate(draft, opts);
    })();
  }

  private handleScheduledStatusExpired = (schedule: PresenceSchedule) => {
    const userId = this.app.account?.id;
    if (!userId) return;

    const revertTo = schedule.revertTo ?? "online";
    const prev = this.app.presence.get(userId);

    this.app.presence.upsert(userId, {
      ...(prev ?? { activities: [] }),
      status: revertTo,
      device: isElectron ? "desktop" : "web",
      updatedAt: Date.now()
    });

    this.lastPresenceHash = null;
    this.clearScheduledStatus();

    if (!this.socket || this.readyState !== GatewayStatus.OPEN) return;

    this.sendPresenceUpdate({
      status: revertTo,
      device: isElectron ? "desktop" : "web",
      activities: isElectron
        ? (prev?.activities ?? [])
        : (prev?.activities?.filter((a) => a.type === "custom") ?? [])
    });
  };

  subscribeUser(userId: string) {
    const next = (this.subscribedUserRefCounts.get(userId) ?? 0) + 1;
    this.subscribedUserRefCounts.set(userId, next);
    this.subscribedUserIds.add(userId);
    if (next > 1) return;
    if (this.readyState !== GatewayStatus.OPEN) return;

    this.send({
      op: GatewayOpcodes.SubscribeUser,
      d: { userId }
    });
  }

  unsubscribeUser(userId: string) {
    const current = this.subscribedUserRefCounts.get(userId) ?? 0;
    if (current <= 1) {
      this.subscribedUserRefCounts.delete(userId);
      this.subscribedUserIds.delete(userId);
      if (this.readyState !== GatewayStatus.OPEN) return;
      this.send({
        op: GatewayOpcodes.UnsubscribeUser,
        d: { userId }
      });
      return;
    }

    this.subscribedUserRefCounts.set(userId, current - 1);
  }

  subscribeInventory(bridgeId: string, minecraftUuid: string) {
    const key = `${bridgeId}:${minecraftUuid.toLowerCase()}`;
    const next = (this.inventorySubscriptionCounts.get(key) ?? 0) + 1;
    this.inventorySubscriptionCounts.set(key, next);
    if (next > 1) return;
    if (this.readyState !== GatewayStatus.OPEN) return;

    this.send({
      op: GatewayOpcodes.InventorySubscribe,
      d: { bridgeId, minecraftUuid }
    });
  }

  unsubscribeInventory(bridgeId: string, minecraftUuid: string) {
    const key = `${bridgeId}:${minecraftUuid.toLowerCase()}`;
    const current = this.inventorySubscriptionCounts.get(key) ?? 0;
    if (current > 1) {
      this.inventorySubscriptionCounts.set(key, current - 1);
      return;
    }

    this.inventorySubscriptionCounts.delete(key);
    if (this.readyState !== GatewayStatus.OPEN) return;
    this.send({
      op: GatewayOpcodes.InventoryUnsubscribe,
      d: { bridgeId, minecraftUuid }
    });
  }

  private resubscribeInventories() {
    for (const key of this.inventorySubscriptionCounts.keys()) {
      const [bridgeId, minecraftUuid] = key.split(":");
      this.send({
        op: GatewayOpcodes.InventorySubscribe,
        d: { bridgeId, minecraftUuid }
      });
    }

    void this.app.queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === "bridges" && query.queryKey[2] === "inventories"
    });
  }

  private request<Data = object>(
    opcode: number,
    data: Record<string, unknown>,
    timeoutMs = 10_000,
    nonce: string = crypto.randomUUID()
  ) {
    return new Promise<GatewayAck<Data>>((resolve) => {
      if (this.readyState !== GatewayStatus.OPEN) {
        resolve({ ok: false, message: "Not connected" });
        return;
      }

      const timer = setTimeout(() => {
        this.pendingRequests.delete(nonce);
        resolve({ ok: false, message: "No response from the server" });
      }, timeoutMs);

      this.pendingRequests.set(nonce, {
        resolve: resolve as (ack: GatewayAck) => void,
        timer
      });
      void this.send({ op: opcode, d: { ...data, nonce } });
    });
  }

  private resolveRequest = (payload: { nonce: string } & GatewayAck) => {
    const entry = this.pendingRequests.get(payload.nonce);
    if (!entry) return;

    clearTimeout(entry.timer);
    this.pendingRequests.delete(payload.nonce);

    const { nonce: _nonce, ...ack } = payload;
    entry.resolve(ack);
  };

  private updateInventoryEdits(
    bridgeId: string,
    minecraftUuid: string,
    update: (state: InventoryEditsState) => InventoryEditsState
  ) {
    this.app.queryClient.setQueryData<InventoryEditsState>(
      inventoryEditsQueryKey(bridgeId, minecraftUuid),
      (prev) => update(prev ?? EMPTY_EDITS)
    );
  }

  async editInventory(
    bridgeId: string,
    minecraftUuid: string,
    serverId: string,
    op: InventoryEditOp
  ) {
    const ack = await this.requestInventoryEdit(GatewayOpcodes.InventoryEdit, {
      bridgeId,
      minecraftUuid,
      serverId,
      op
    });
    if (ack.ok && ack.edit) {
      const { edit } = ack;
      this.updateInventoryEdits(bridgeId, minecraftUuid, (prev) =>
        applyEditUpdates(prev, [edit])
      );
    }
    return ack;
  }

  cancelInventoryEdit(bridgeId: string, editId: string) {
    return this.requestInventoryEdit(GatewayOpcodes.InventoryEditCancel, {
      bridgeId,
      editId
    });
  }

  private requestInventoryEdit(opcode: number, data: Record<string, unknown>) {
    return this.request(opcode, data) as Promise<InventoryEditAck>;
  }

  async requestLyrics(
    trackName: string,
    artistName: string,
    durationMs: number
  ) {
    const ack = await this.request<{ lyrics?: LyricsResult | null }>(
      GatewayOpcodes.LyricsRequest,
      { trackName, artistName, durationMs }
    );
    return ack.ok ? (ack.lyrics ?? null) : null;
  }

  async importDiscordServer(
    guildId: string,
    target: { spaceName: string } | { targetSpaceId: string },
    selection: DiscordImportSelection,
    onProgress: (progress: DiscordImportProgressPayload) => void
  ) {
    const nonce = crypto.randomUUID();
    this.discordImportProgressListeners.set(nonce, onProgress);

    try {
      return await this.request<DiscordImportResult>(
        GatewayOpcodes.DiscordImportExecute,
        { guildId, ...target, ...selection },
        5 * 60_000,
        nonce
      );
    } finally {
      this.discordImportProgressListeners.delete(nonce);
    }
  }

  private onDiscordImportProgress = (payload: DiscordImportProgressPayload) => {
    this.discordImportProgressListeners.get(payload.nonce)?.(payload);
  };

  async uploadActivityArt(image: string) {
    const ack = await this.request<{ url?: string }>(
      GatewayOpcodes.ActivityArtUpload,
      { image }
    );
    return ack.ok ? (ack.url ?? null) : null;
  }

  sendBookmark(action: "add" | "remove", messageId: string) {
    return this.request(
      action === "add"
        ? GatewayOpcodes.BookmarkAdd
        : GatewayOpcodes.BookmarkRemove,
      { messageId }
    );
  }

  async updateOnboarding(step: OnboardingStep | null) {
    await when(
      () => this.isSessionReady && this.readyState === GatewayStatus.OPEN,
      { timeout: 8_000 }
    ).catch(() => undefined);

    const ack = await this.request<{ step: OnboardingStep | null }>(
      GatewayOpcodes.OnboardingUpdate,
      { step }
    );
    if (!ack.ok) {
      this.logger.warn(`[Onboarding] Save failed: ${ack.message ?? "unknown"}`);
      return false;
    }

    this.app.settings?.setOnboardingStep(ack.step);
    return true;
  }

  async listBookmarks() {
    const ack = await this.request<{
      bookmarks: APIMessageBookmarkWithMessage[];
    }>(GatewayOpcodes.BookmarkList, {});
    if (!ack.ok) throw new Error(ack.message ?? "Failed to load bookmarks");
    return ack.bookmarks;
  }

  async updateSpaceMemberProfile(
    spaceId: string,
    fields: {
      nickname?: string;
      pronouns?: string;
      bio?: string;
      avatar?: string | null;
      banner?: string | null;
    },
    userId?: string
  ) {
    const ack = await this.request<{ member: APISpaceMember | null }>(
      GatewayOpcodes.SpaceMemberProfileUpdate,
      { spaceId, ...(userId ? { userId } : {}), ...fields }
    );
    if (ack.ok && ack.member) {
      this.app.spaces.get(spaceId)?.members.update(ack.member);
    }
    return ack;
  }

  createBridgeSetupCode(bridgeId: string) {
    return this.request<{ code: string; expiresAt: string }>(
      GatewayOpcodes.BridgeSetupCode,
      { bridgeId }
    );
  }

  redeemBridgeSetupCode(bridgeId: string, code: string) {
    return this.request<{ serverId: string }>(
      GatewayOpcodes.BridgeSetupRedeem,
      { bridgeId, code }
    );
  }

  removeBridgeServer(bridgeId: string, serverId: string) {
    return this.request<{ serverId: string }>(
      GatewayOpcodes.BridgeServerRemove,
      { bridgeId, serverId }
    );
  }

  updateBridgeServerSettings(
    bridgeId: string,
    serverId: string,
    patch: Partial<BridgeServerSettings>
  ) {
    return this.request<{ serverId: string; settings: BridgeServerSettings }>(
      GatewayOpcodes.BridgeServerSettings,
      { bridgeId, serverId, ...patch }
    );
  }

  listStaffSpaces(filter: { query?: string; flag?: string; before?: string }) {
    return this.request<{ spaces: APIStaffSpace[]; hasMore: boolean }>(
      GatewayOpcodes.StaffSpaceList,
      {
        ...(filter.query ? { query: filter.query } : {}),
        ...(filter.flag ? { flag: filter.flag } : {}),
        ...(filter.before ? { before: filter.before } : {})
      }
    );
  }

  setStaffSpaceFlag(spaceId: string, flag: string, enabled: boolean) {
    return this.request<{ spaceId: string; flags: bigint }>(
      GatewayOpcodes.StaffSpaceFlagSet,
      { spaceId, flag, enabled }
    );
  }

  getStaffSpace(spaceId: string) {
    return this.request<{ space: APIStaffSpace }>(
      GatewayOpcodes.StaffSpaceGet,
      { spaceId }
    );
  }

  listStaffSpaceActions(spaceId: string, before?: string) {
    return this.request<{ actions: APIStaffAction[]; hasMore: boolean }>(
      GatewayOpcodes.StaffSpaceActionList,
      { spaceId, ...(before ? { before } : {}) }
    );
  }

  setStaffSpaceLockdown(spaceId: string, enabled: boolean, reason: string) {
    return this.request<{ space: APIStaffSpace }>(
      GatewayOpcodes.StaffSpaceLockdownSet,
      { spaceId, enabled, reason }
    );
  }

  setStaffSpaceVanity(
    spaceId: string,
    vanityCode: string | null,
    reason: string
  ) {
    return this.request<{ space: APIStaffSpace }>(
      GatewayOpcodes.StaffSpaceVanitySet,
      { spaceId, vanityCode, reason }
    );
  }

  deleteStaffSpace(spaceId: string, reason: string) {
    return this.request<{ spaceId: string }>(GatewayOpcodes.StaffSpaceDelete, {
      spaceId,
      reason
    });
  }

  listStaffSpaceNotes(spaceId: string, before?: string) {
    return this.request<{ notes: APIStaffNote[]; hasMore: boolean }>(
      GatewayOpcodes.StaffSpaceNoteList,
      { spaceId, ...(before ? { before } : {}) }
    );
  }

  addStaffSpaceNote(spaceId: string, content: string) {
    return this.request<{ note: APIStaffNote }>(
      GatewayOpcodes.StaffSpaceNoteAdd,
      { spaceId, content }
    );
  }

  listStaffReports(
    target: { userId: string } | { spaceId: string },
    before?: string
  ) {
    return this.request<{ reports: APIReport[]; hasMore: boolean }>(
      GatewayOpcodes.StaffReportList,
      { ...target, ...(before ? { before } : {}) }
    );
  }

  listStaffActions(filter: {
    actorId?: string;
    category?: string;
    before?: string;
  }) {
    return this.request<{ actions: APIStaffAction[]; hasMore: boolean }>(
      GatewayOpcodes.StaffActionList,
      {
        ...(filter.actorId ? { actorId: filter.actorId } : {}),
        ...(filter.category ? { category: filter.category } : {}),
        ...(filter.before ? { before: filter.before } : {})
      }
    );
  }

  listStaffActors() {
    return this.request<{ actors: APIStaffAction["actor"][] }>(
      GatewayOpcodes.StaffActorList,
      {}
    );
  }

  getSpaceVanity(spaceId: string) {
    return this.request<{
      uses: number;
      application: APIPartnerApplication | null;
      canReapplyAt: string | null;
    }>(GatewayOpcodes.SpaceVanityGet, { spaceId });
  }

  submitPartnerApplication(spaceId: string, pitch: string) {
    return this.request<{ application: APIPartnerApplication }>(
      GatewayOpcodes.PartnerApplicationSubmit,
      { spaceId, pitch }
    );
  }

  listStaffApplications(filter: { status?: string; before?: string }) {
    return this.request<{
      applications: APIStaffApplication[];
      hasMore: boolean;
    }>(GatewayOpcodes.StaffApplicationList, {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.before ? { before: filter.before } : {})
    });
  }

  reviewStaffApplication(
    applicationId: string,
    accepted: boolean,
    response?: string
  ) {
    return this.request<{ application: APIStaffApplication }>(
      GatewayOpcodes.StaffApplicationReview,
      { applicationId, accepted, ...(response ? { response } : {}) }
    );
  }

  getStaffQueueCounts() {
    return this.request<{ counts: StaffQueueCounts }>(
      GatewayOpcodes.StaffQueueCounts,
      {}
    );
  }

  setReminder(messageId: string, remindAt: string) {
    return this.request<{ reminder: APIMessageReminder }>(
      GatewayOpcodes.ReminderSet,
      { messageId, remindAt }
    );
  }

  deleteReminder(messageId: string) {
    return this.request(GatewayOpcodes.ReminderDelete, { messageId });
  }

  async listReminders() {
    const ack = await this.request<{
      reminders: APIMessageReminderWithMessage[];
    }>(GatewayOpcodes.ReminderList, {});
    if (!ack.ok) throw new Error(ack.message ?? "Failed to load reminders");
    return ack.reminders;
  }

  editScheduledMessage(
    id: string,
    changes: { content?: string; scheduledFor?: string }
  ) {
    return this.request<{ scheduledMessage: APIScheduledMessage }>(
      GatewayOpcodes.ScheduledMessageEdit,
      { id, ...changes }
    );
  }

  deleteScheduledMessage(id: string) {
    return this.request(GatewayOpcodes.ScheduledMessageDelete, { id });
  }

  async listNotifications(before?: string) {
    const ack = await this.request<{
      notifications: APINotification[];
      hasMore: boolean;
    }>(GatewayOpcodes.NotificationList, before ? { before } : {});
    return ack.ok
      ? { notifications: ack.notifications, hasMore: ack.hasMore }
      : null;
  }

  markNotificationsRead(ids?: string[]) {
    return this.request(
      GatewayOpcodes.NotificationMarkRead,
      ids ? { ids } : { all: true }
    );
  }

  deleteNotification(id: string) {
    return this.request(GatewayOpcodes.NotificationDelete, { id });
  }

  async listMentions(filters: {
    before?: string;
    includeEveryone: boolean;
    includeRoles: boolean;
    spaceId?: string;
  }) {
    const ack = await this.request<MentionsPage>(
      GatewayOpcodes.MentionList,
      Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== undefined)
      )
    );
    if (!ack.ok) throw new Error(ack.message ?? "Failed to load mentions");
    return {
      messages: ack.messages,
      hasMore: ack.hasMore,
      nextBefore: ack.nextBefore
    };
  }

  dismissMention(messageId: string) {
    return this.request(GatewayOpcodes.MentionDismiss, { messageId });
  }

  clearAllMentions() {
    return this.request(GatewayOpcodes.MentionClearAll, {});
  }

  private resolveMediaArtwork = (trackKey: string) =>
    resolveMediaArtworkUrl(
      trackKey,
      (image) => this.uploadActivityArt(image),
      () => this.refreshPresenceActivities()
    );

  private resubscribeUsers() {
    for (const userId of this.subscribedUserIds) {
      this.send({
        op: GatewayOpcodes.SubscribeUser,
        d: { userId }
      });
    }
  }

  send = (payload: any) => {
    this.sendChain = this.sendChain
      .then(() => this.sendImmediate(payload))
      .catch((error) => {
        this.logger.error("Failed to send message", error);
      });
    return this.sendChain;
  };

  private sendImmediate = async (payload: any) => {
    if (!this.socket) {
      this.logger.error("Socket is not open");
      return;
    }
    if (this.socket.readyState !== WebSocket.OPEN) {
      this.logger.error(
        `Socket is not open; readyState: ${this.socket.readyState}`
      );
      return;
    }

    try {
      let encodedBytes: any;

      if (this.encoding === "etf") {
        if (!window.api) {
          this.logger.error("[send] window.api is not available");
          return;
        }
        if (!window.api.codec) {
          this.logger.error("[send] window.api.codec is not available");
          return;
        }

        const plainPayload = JSON.parse(JSON.stringify(payload));
        const encoded = await window.api.codec.etfEncode(plainPayload);

        encodedBytes = Uint8Array.from(encoded);
      } else {
        encodedBytes = this.codec.encode(payload);
      }

      const finalBytes =
        this.compress === "none"
          ? encodedBytes
          : this.compressor.compress(encodedBytes);

      this.socket.send(finalBytes);
      this.logger.debug(`[Gateway] <- ${payload.op}`);
    } catch (error) {
      this.logger.error("Failed to send message", error);
    }
  };

  private getEffectiveStatus(): PresenceStatus {
    const userId = this.app.account?.id;
    if (!userId) return "online";

    const scheduled = this.app.presence.scheduledStatus;
    if (scheduled && scheduled.until > Date.now()) return scheduled.status;

    const status = this.app.presence.get(userId)?.status ?? "online";
    if (status === "offline") return "online";
    return status;
  }

  private setupListeners() {
    this.socket!.onopen = this.onOpen;
    this.socket!.onmessage = this.onMessage;
    this.socket!.onerror = this.onError;
    this.socket!.onclose = this.onClose;
  }

  private setupDispatchHandlers() {
    // Connection
    this.dispatchHandlers.set(GatewayDispatchEvents.Ready, this.onReady);
    this.dispatchHandlers.set(GatewayDispatchEvents.Resume, this.onResume);

    // Presence
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PresenceUpdate,
      this.onPresenceUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PresenceScheduleUpdate,
      this.onPresenceScheduleUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.CustomStatusScheduleUpdate,
      this.onCustomStatusScheduleUpdate
    );

    // User
    this.dispatchHandlers.set(
      GatewayDispatchEvents.UserUpdate,
      this.onUserUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.UserSettingsUpdate,
      this.onUserSettingsUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ThemeUpdate,
      this.onThemeUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.CosmeticUpdate,
      this.onCosmeticUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.CosmeticDelete,
      this.onCosmeticDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.UserProfileUpdate,
      this.onUserProfileUpdate
    );

    // Spaces
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceCreate,
      this.onSpaceCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceDelete,
      this.onSpaceDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceUpdate,
      this.onSpaceUpdate
    );

    // Channels
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelCreate,
      this.onChannelCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelUpdate,
      this.onChannelUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelUpdateBulk,
      this.onChannelUpdateBulk
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelDeleteBulk,
      this.onChannelDeleteBulk
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelDelete,
      this.onChannelDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ThreadCreate,
      this.onThreadUpsert
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ThreadUpdate,
      this.onThreadUpsert
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ThreadDelete,
      this.onThreadDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ForumUpdate,
      this.onForumUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ThreadMembersUpdate,
      this.onThreadMembersUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceEventCreate,
      this.onSpaceEventUpsert
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceEventUpdate,
      this.onSpaceEventUpsert
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceEventDelete,
      this.onSpaceEventDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceEventUserAdd,
      this.onSpaceEventUserAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceEventUserRemove,
      this.onSpaceEventUserRemove
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelRecipientAdd,
      this.onChannelRecipientAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ChannelRecipientRemove,
      this.onChannelRecipientRemove
    );

    // Messages
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageAck,
      this.onMessageAck
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageAckBulk,
      this.onMessageAckBulk
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ReadStateUpdate,
      this.onReadStateUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceNotificationSettingsUpdate,
      this.onSpaceNotificationSettingsUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceChannelFollowsUpdate,
      this.onSpaceChannelFollowsUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageCreate,
      this.onMessageCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageUpdate,
      this.onMessageUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageDelete,
      this.onMessageDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageDeleteBulk,
      this.onMessageDeleteBulk
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReactionAdd,
      this.onMessageReactionAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReactionRemove,
      this.onMessageReactionRemove
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReactionRemoveAll,
      this.onMessageReactionRemoveAll
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReactionRemoveEmoji,
      this.onMessageReactionRemoveEmoji
    );

    // Invites
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InviteCreate,
      this.onInviteCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InviteDelete,
      this.onInviteDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InviteUpdate,
      this.onInviteUpdate
    );

    // Members
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberAdd,
      this.onSpaceMemberAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberRemove,
      this.onSpaceMemberRemove
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberUpdate,
      this.onSpaceMemberUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberProfileUpdate,
      this.onSpaceMemberProfileUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberListUpdate,
      this.onSpaceMemberListUpdate
    );

    // Roles
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RoleCreate,
      this.onRoleCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RoleUpdate,
      this.onRoleUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RoleDelete,
      this.onRoleDelete
    );

    // Role assignments
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberRoleAdd,
      this.onMemberRoleAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceMemberRoleRemove,
      this.onMemberRoleRemove
    );

    // Voice
    this.dispatchHandlers.set(
      GatewayDispatchEvents.VoiceServerUpdate,
      this.app.voice.onVoiceServerUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.VoiceStateSync,
      this.app.voice.onVoiceStateSync
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.VoiceStateUpdate,
      this.app.voice.onVoiceStateUpdate
    );

    this.dispatchHandlers.set(
      GatewayDispatchEvents.CallCreate,
      this.onCallCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.CallUpdate,
      this.onCallUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.CallDelete,
      this.onCallDelete
    );

    // Expression
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ExpressionCreate,
      this.onExpressionCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ExpressionUpdate,
      this.onExpressionUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.VoiceChannelEffectSend,
      this.onVoiceChannelEffectSend
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ExpressionDelete,
      this.onExpressionDelete
    );

    // Relationships
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RelationshipCreate,
      this.onRelationshipCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RelationshipUpdate,
      this.onRelationshipUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.RelationshipDelete,
      this.onRelationshipDelete
    );

    // Minecraft bridge
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MinecraftLinkUpdate,
      this.onMinecraftLinkUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeChat,
      this.onBridgeChat
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeJoin,
      this.onBridgeJoin
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeLeave,
      this.onBridgeLeave
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeVoiceJoin,
      this.onBridgeVoiceJoin
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeVoiceLeave,
      this.onBridgeVoiceLeave
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgePresence,
      this.onBridgePresence
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeMemberAdd,
      this.onBridgeMemberAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeMemberRemove,
      this.onBridgeMemberRemove
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeInventoryUpdate,
      this.onBridgeInventoryUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeGameEvent,
      this.onBridgeGameEvent
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeServerStatus,
      this.onBridgeServerStatus
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeUpdate,
      this.onBridgeUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeServersUpdate,
      this.onBridgeServersUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeAck,
      this.onBridgeAck
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeInventoryUpdate,
      this.onBridgeInventoryUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeInventoryEdits,
      this.onBridgeInventoryEdits
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.BridgeInventoryEditUpdate,
      this.onBridgeInventoryEditUpdate
    );

    // Space Bans
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceBanAdd,
      this.onSpaceBanAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceBanRemove,
      this.onSpaceBanRemove
    );

    this.dispatchHandlers.set(
      GatewayDispatchEvents.InteractionDeferred,
      this.onInteractionDeferred
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InteractionSuccess,
      this.onInteractionSuccess
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InteractionModalCreate,
      this.onInteractionModalCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.SpaceCommandsUpdate,
      this.onSpaceCommandsUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.UserCommandsUpdate,
      this.onUserCommandsUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.InteractionAutocomplete,
      this.onInteractionAutocomplete
    );

    // Typing
    this.dispatchHandlers.set(
      GatewayDispatchEvents.TypingStart,
      this.onTypingStart
    );

    // Posts
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostCreate,
      this.onPostCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostUpdate,
      this.onPostUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostDelete,
      this.onPostDelete
    );

    // Post Comments
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostCommentCreate,
      this.onPostCommentCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostCommentUpdate,
      this.onPostCommentUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostCommentDelete,
      this.onPostCommentDelete
    );

    // Post Engagement
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostLikeAdd,
      this.onPostLikeAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostLikeRemove,
      this.onPostLikeRemove
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostShareAdd,
      this.onPostShareAdd
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.PostShareRemove,
      this.onPostShareRemove
    );

    // Bookmarks
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageBookmarkCreate,
      this.onMessageBookmarkCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageBookmarkDelete,
      this.onMessageBookmarkDelete
    );

    for (const ackEvent of [
      GatewayDispatchEvents.BridgeInventoryEditAck,
      GatewayDispatchEvents.BridgeSetupAck,
      GatewayDispatchEvents.BridgeServerRemoveAck,
      GatewayDispatchEvents.BridgeServerSettingsAck,
      GatewayDispatchEvents.LyricsResult,
      GatewayDispatchEvents.ActivityArtResult,
      GatewayDispatchEvents.MessageBookmarkAck,
      GatewayDispatchEvents.MessageReminderAck,
      GatewayDispatchEvents.SpaceMemberProfileAck,
      GatewayDispatchEvents.ScheduledMessageAck,
      GatewayDispatchEvents.NotificationAck,
      GatewayDispatchEvents.MentionAck,
      GatewayDispatchEvents.StaffAck,
      GatewayDispatchEvents.SpaceVanityAck,
      GatewayDispatchEvents.DiscordImportAck,
      GatewayDispatchEvents.SpaceMembersChunk,
      GatewayDispatchEvents.OnboardingAck
    ]) {
      this.dispatchHandlers.set(ackEvent, this.resolveRequest);
    }

    this.dispatchHandlers.set(
      GatewayDispatchEvents.DiscordImportProgress,
      this.onDiscordImportProgress
    );

    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReminderUpdate,
      this.onMessageReminderUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MessageReminderDelete,
      this.onMessageReminderDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ScheduledMessageUpdate,
      this.onScheduledMessageUpdate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.ScheduledMessageDelete,
      this.onScheduledMessageDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.NotificationCreate,
      this.onNotificationCreate
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.NotificationRead,
      this.onNotificationRead
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.NotificationDelete,
      this.onNotificationDelete
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MentionDismiss,
      this.onMentionDismiss
    );
    this.dispatchHandlers.set(
      GatewayDispatchEvents.MentionsCleared,
      this.onMentionsCleared
    );
  }

  private resolveChannel(channelId: Snowflake): Promise<Channel | undefined> {
    const existing = this.app.channels.get(channelId);
    if (existing) return Promise.resolve(existing);

    if (this.resolvingChannels.has(channelId))
      return this.resolvingChannels.get(channelId)!;

    const promise = this.app.channels
      .resolve(channelId)
      .finally(() => this.resolvingChannels.delete(channelId));

    this.resolvingChannels.set(channelId, promise);
    return promise;
  }

  private onOpen = () => {
    this.logger.info(
      `[Connected] ${this.url} (took ${Date.now() - this.connectionStartTime!}ms)`
    );
    this.readyState = GatewayStatus.OPEN;
    this.isSessionReady = false;
    this.reconnectTimeout = 0;
    this.clearReconnect();
    void this.app.checkClientVersion();

    if (this.sessionId && this.app.account) {
      this.logger.info("[Gateway] Resuming session");
      this.handleResume();
    } else {
      if (this.sessionId && !this.app.account) {
        this.logger.info(
          "[Gateway] Resume state without local data; identifying"
        );
        this.sessionId = null;
        this.sequence = 0;
        this.clearResumeState();
      }
      this.logger.info("[Gateway] Identifying");
      this.handleIdentify();
    }
  };

  private handleIdentify() {
    this.logger.debug(
      `[Identify] Socket state: ${this.socket?.readyState}, token: ${this.app.token ? "set" : "not set"}`
    );

    if (!this.app.token) {
      this.logger.error("Cannot identify, token is not set");
      return;
    }

    this.identifyStartTime = Date.now();

    this.send({
      op: GatewayOpcodes.Identify,
      d: { token: this.app.token }
    });
  }

  private onMessage = async (event: MessageEvent) => {
    this.lastInboundAt = Date.now();
    try {
      let rawBytes: Uint8Array;

      if (typeof event.data === "string") {
        rawBytes = new TextEncoder().encode(event.data);
      } else if (event.data instanceof ArrayBuffer) {
        rawBytes = new Uint8Array(event.data);
      } else if (event.data instanceof Blob) {
        rawBytes = new Uint8Array(await event.data.arrayBuffer());
      } else {
        this.logger.error("Unknown message data type");
        return;
      }

      const bytes =
        this.compress === "none"
          ? rawBytes
          : this.compressor.decompress(rawBytes);

      let payload: any;

      try {
        // Try the configured encoding first
        if (this.encoding === "etf") {
          payload = await window.api.codec.etfDecode(Array.from(bytes));
        } else {
          payload = this.codec.decode(bytes);
        }
      } catch (etfError) {
        // If ETF fails, try JSON as fallback
        this.logger.warn(
          `[onMessage] ${this.encoding} decode failed, trying JSON fallback:`,
          etfError
        );
        try {
          payload = JSON.parse(new TextDecoder().decode(bytes));
        } catch (jsonError) {
          this.logger.error(
            `[onMessage] Both ${this.encoding} and JSON decode failed`
          );
          throw jsonError;
        }
      }

      this.handlePayload(payload);
    } catch (error) {
      this.logger.error("Failed to decode gateway message", error);
    }
  };

  private handlePayload = (payload: any) => {
    if (payload.op !== GatewayOpcodes.Dispatch) {
      this.logger.debug(`[Gateway] -> ${payload.op}`);
    }

    switch (payload.op) {
      case GatewayOpcodes.Dispatch:
        this.handleDispatch(payload);
        break;
      case GatewayOpcodes.Heartbeat:
        this.sendHeartbeat();
        break;
      case GatewayOpcodes.Reconnect:
        this.handleReconnect();
        break;
      case GatewayOpcodes.InvalidSession:
        this.handleInvalidSession(payload.d);
        break;
      case GatewayOpcodes.Hello:
        this.handleHello(payload.d);
        break;
      case GatewayOpcodes.HeartbeatAck:
        this.handleHeartbeatAck();
        break;
      case GatewayOpcodes.System:
        this.handleSystem(payload.d);
        break;
      default:
        this.logger.debug("Received unknown opcode");
        break;
    }
  };

  private handleSystem = (data: { message?: string } | null) => {
    const message = data?.message?.trim();
    if (!message) return;

    const voice = this.app.voice;
    if (
      voice.connectionStatus === "connecting" ||
      voice.connectionStatus === "failed"
    ) {
      voice.failJoinFromSystem(message);
    }
  };

  private onError = (event: Event) => {
    this.logger.error(`[Socket Error]`, event);
  };

  private onClose = (event: CloseEvent) => {
    this.readyState = GatewayStatus.CLOSED;
    this.isSessionReady = false;
    this.stopPresenceLoop();
    this.handleClose(event.code);
  };

  private markGatewayUnavailable() {
    this.app.setGatewayReady(false);
  }

  private handleInvalidSession = (resumable: boolean) => {
    this.stopHeartbeat();
    this.markGatewayUnavailable();

    this.logger.debug(`Received invalid session; Can Resume: ${resumable}`);
    this.reconnectTimeout = 0;
    if (!resumable) {
      this.reset();
      this.clearResumeState();
      return;
    }

    this.handleResume();
  };

  private handleReconnect() {
    this.markGatewayUnavailable();
    this.logger.debug(`[Gateway] -> Reconnect`);
    this.teardownSocket("server-reconnect");
    this.startReconnect();
  }

  private handleResume() {
    if (!this.app.token) {
      this.logger.error("Cannot resume, token is not set");
      this.reset();
      this.app.logout();
      return;
    }

    if (!this.sessionId) {
      this.logger.warn("Cannot resume without sessionId; identifying");
      this.handleIdentify();
      return;
    }

    this.send({
      op: GatewayOpcodes.Resume,
      d: {
        token: this.app.token,
        sessionId: this.sessionId,
        seq: this.sequence
      }
    });

    this.logger.debug(`[Gateway] -> ${GatewayOpcodes.Resume}`, {
      sessionId: this.sessionId,
      seq: this.sequence
    });
  }

  private handleHello(data: any) {
    this.heartbeatInterval = data.heartbeatInterval;
    this.logger.info(
      `[Hello] heartbeat interval: ${data.heartbeatInterval} (took ${Date.now() - this.connectionStartTime!}ms)`
    );
    this.startHeartbeat();
  }

  private handleClose = (code?: number) => {
    if (this.manualDisconnect) {
      this.manualDisconnect = false;
      this.cleanup();
      this.reset();
      this.markGatewayUnavailable();
      return;
    }

    this.app.voice.onGatewayDisconnected();
    this.stopHeartbeat();
    this.socket = null;
    this.readyState = GatewayStatus.CLOSED;
    this.markGatewayUnavailable();

    if (
      code === GatewayCloseCodes.ForceLogout ||
      code === GatewayCloseCodes.AuthenticationFailed
    ) {
      this.reset();
      void this.app.logout();
      return;
    }

    if (code === GatewayCloseCodes.NotAuthenticated) return;

    if (this.reconnectTimeout <= 0) this.reconnectTimeout = RECONNECT_TIMEOUT;
    else
      this.reconnectTimeout = Math.min(
        RECONNECT_MAX_TIMEOUT,
        this.reconnectTimeout * 2
      );

    this.logger.debug(
      `Websocket closed with code ${code}; Will reconnect in ${(
        this.reconnectTimeout / 1000
      ).toFixed(2)} seconds.`
    );

    this.startReconnect();
  };

  private reset = () => {
    this.sessionId = null;
    this.sequence = 0;
    this.readyState = GatewayStatus.CLOSED;
    this.subscribedUserIds.clear();
    this.subscribedUserRefCounts.clear();
    this.clearResumeState();
  };

  private startHeartbeat = () => {
    this.stopHeartbeat();
    this.heartbeatAck = true;

    const heartbeatFn = () => {
      if (this.heartbeatAck) {
        this.heartbeatAck = false;
        this.sendHeartbeat();
      } else {
        this.handleHeartbeatTimeout();
      }
    };

    this.initialHeartbeatTimeout = setTimeout(
      () => {
        this.initialHeartbeatTimeout = null;
        this.heartbeat = setInterval(heartbeatFn, this.heartbeatInterval!);
        heartbeatFn();
      },
      Math.floor(Math.random() * this.heartbeatInterval!)
    );
  };

  private stopHeartbeat = () => {
    if (this.heartbeat) {
      clearInterval(this.heartbeat);
      this.heartbeat = null;
    }

    if (this.initialHeartbeatTimeout) {
      clearTimeout(this.initialHeartbeatTimeout);
      this.initialHeartbeatTimeout = null;
    }
  };

  private handleHeartbeatTimeout = () => {
    this.logger.warn(
      `[Heartbeat ACK Timeout] should reconnect in ${(RECONNECT_TIMEOUT / 1000).toFixed(2)} seconds`
    );

    this.reconnectTimeout = RECONNECT_TIMEOUT;
    this.markGatewayUnavailable();
    this.teardownSocket("heartbeat-timeout");
    this.startReconnect();
  };

  private sendHeartbeat = () => {
    const payload = {
      op: GatewayOpcodes.Heartbeat,
      d: this.sequence
    };
    this.logger.debug("Sending heartbeat");
    this.send(payload);
  };

  private cleanup = () => {
    this.logger.debug("Cleaning up");
    this.stopHeartbeat();
    this.socket = null;
    this.readyState = GatewayStatus.CLOSED;
  };

  private handleHeartbeatAck = () => {
    this.logger.debug("Received heartbeat ack");
    this.heartbeatAck = true;
    const probe = this.foregroundProbeResolve;
    if (probe) {
      this.clearForegroundProbe();
      probe(true);
    }
  };

  private handleDispatch = (data: any) => {
    const { d, t, s } = data;
    this.logger.debug(`[Gateway] -> ${t}`);
    if (typeof s === "number") {
      this.sequence = s;
      this.persistResumeState();
    }

    const handler = this.dispatchHandlers.get(t);
    if (!handler) {
      this.logger.debug(`No handler for dispatch event ${t}`);
      return;
    }

    const parsedData = normalizeJSON(d);

    handler(parsedData);
  };

  private onResume = (payload?: {
    calls?: APICall[];
    voiceStates?: APIVoiceState[];
  }) => {
    this.logger.debug("[Resume] Session");

    if (!this.app.account) {
      this.logger.warn(
        "[Resume] No local session data; falling back to Identify"
      );
      this.sessionId = null;
      this.sequence = 0;
      this.clearResumeState();
      this.handleIdentify();
      return;
    }

    if (payload?.calls) {
      this.app.calls.hydrate(payload.calls);
    }

    if (Array.isArray(payload?.voiceStates)) {
      this.app.voiceStates.replace(payload.voiceStates);
    }

    this.resubscribeUsers();
    this.resubscribeInventories();
    this.resubscribeMemberLists();
    this.refetchBridges();
    this.app.setGatewayReady(true);
    this.isSessionReady = true;
    this.startPresenceLoop();
    this.app.voice.onGatewayReconnected();
  };

  // NOTE: Dispatcher Handlers start here
  private onThemeUpdate = (theme: APITheme) => {
    this.app.themes.applyRemoteUpdate(theme);
  };

  private onCosmeticUpdate = (cosmetic: APICosmetic) => {
    this.app.cosmetics.upsert(cosmetic);
  };

  private onCosmeticDelete = ({ id }: { id: string }) => {
    this.app.cosmetics.remove(id);
  };

  private onReady = async (payload: GatewayReadyPayload) => {
    this.logger.info(
      `[Ready] took ${Date.now() - (this.identifyStartTime ?? 0)}ms`
    );

    const {
      sessionId,
      user,
      themes,
      savedThemes,
      spaces,
      channels,
      relationships,
      settings,
      expressions,
      readStates,
      spaceNotificationSettings,
      spaceChannelFollows,
      mergedPresences,
      profile,
      presenceSchedule,
      customStatusSchedule,
      calls,
      voiceStates,
      users,
      minecraftLink,
      bookmarkedMessageIds,
      reminders,
      scheduledMessages,
      unreadNotificationCount,
      threads
    } = payload;

    this.sessionId = sessionId;
    this.persistResumeState();

    this.app.setUser(user, settings);
    this.app.users.add(user);
    if (users?.length) this.app.users.addAll(users);
    this.app.themes.addAll(themes);
    this.app.themes.setSaved(savedThemes ?? []);
    this.app.spaces.addAll(spaces);
    this.app.channels.addAll(channels);
    for (const thread of threads ?? []) this.app.channels.upsertThread(thread);
    this.app.channels.all.forEach((channel) => channel.messages.clear());
    this.app.relationships.addAll(relationships);
    this.app.bookmarks.replaceAll(bookmarkedMessageIds ?? []);
    this.app.reminders.replaceAll(reminders ?? []);
    this.app.scheduledMessages.replaceAll(scheduledMessages ?? []);
    this.app.notifications.resetFromReady(unreadNotificationCount ?? 0);
    this.app.queryClient.removeQueries({ queryKey: ["mentions"] });
    this.app.readStates.addAll(readStates);
    if (spaceNotificationSettings?.length) {
      this.app.spaceNotifications.addAll(spaceNotificationSettings);
    }
    this.app.channelFollows.replaceAll(spaceChannelFollows ?? []);
    this.app.expressions.addAll(expressions);
    this.app.calls.hydrate(calls);
    if (Array.isArray(voiceStates)) {
      this.app.voiceStates.replace(voiceStates);
    }
    this.app.queryClient.setQueryData(
      ["me", "bridges", "link"],
      minecraftLink ?? null
    );

    if (profile) {
      this.app.profiles.add(profile);
    }

    if (mergedPresences) {
      for (const [userId, presence] of Object.entries(mergedPresences)) {
        this.app.presence.upsert(userId, presence);
      }
    }

    this.app.presence.setScheduledStatus(presenceSchedule ?? null);
    this.app.customStatus.setScheduledCustomStatus(
      customStatusSchedule ?? null
    );
    this.app.presence.rearmScheduledStatusTimer();
    this.app.customStatus.rearmScheduledCustomStatusTimer();

    this.reconnectTimeout = 0;
    this.clearReconnect();
    this.resubscribeUsers();
    this.resubscribeInventories();
    for (const space of this.app.spaces.all) space.clearMemberListWindow();
    this.resubscribeMemberLists();
    this.refetchBridges();
    this.app.setGatewayReady(true);
    this.isSessionReady = true;
    this.app.startBadgeWatch();
    this.app.startMemberSweep();

    if (isElectron) {
      void ensureRemoteGameCatalog(() =>
        this.app.rest.get("/games/catalog")
      ).then(() => {
        this.refreshPresenceActivities();
      });
    } else {
      this.refreshPresenceActivities();
    }

    this.startPresenceLoop();
    this.app.voice.onGatewayReconnected();
  };

  private onCallCreate = (payload: APICall) => {
    this.app.calls.onCallCreate(payload);
    const channelId = String(payload.channelId);
    if (!this.app.channels.get(channelId)) {
      void this.resolveChannel(channelId);
    }
  };

  private onCallUpdate = (payload: APICall) => {
    this.app.calls.onCallUpdate(payload);
  };

  private onCallDelete = (payload: APICall & { reason?: string }) => {
    this.app.calls.onCallDelete(payload);
  };

  // Presence
  private trackableActivityFingerprint(
    presence?: { activities?: PresenceActivity[] } | null
  ) {
    return (presence?.activities ?? [])
      .filter((a) => a.type === "playing" || a.type === "listening")
      .map((a) => `${a.type}|${a.applicationId ?? ""}|${a.name}`)
      .sort()
      .join("\0");
  }

  private scheduleRecentActivitiesRefresh(userId: string) {
    window.setTimeout(() => {
      void this.app.queryClient.invalidateQueries({
        queryKey: ["user-recent-activities", String(userId)]
      });
    }, 800);
  }

  private onPresenceUpdate = (payload: any) => {
    if (payload?.userId && payload?.presence) {
      const prevFingerprint = this.trackableActivityFingerprint(
        this.app.presence.get(payload.userId)
      );
      this.app.presence.upsert(payload.userId, payload.presence);

      const selfId = this.app.account?.id;
      if (selfId && String(payload.userId) === String(selfId)) {
        const custom =
          payload.presence.activities?.find(
            (a: PresenceActivity) => a.type === "custom"
          ) ?? null;
        this.app.customStatus.syncFromPresenceActivity(custom);
      }

      const nextFingerprint = this.trackableActivityFingerprint(
        payload.presence
      );
      if (prevFingerprint !== nextFingerprint) {
        this.scheduleRecentActivitiesRefresh(payload.userId);
      }
      return;
    }

    const list = payload?.presences;
    if (Array.isArray(list)) {
      for (const item of list) {
        if (!item?.userId || !item?.presence) continue;
        const prevFingerprint = this.trackableActivityFingerprint(
          this.app.presence.get(item.userId)
        );
        this.app.presence.upsert(item.userId, item.presence);
        const nextFingerprint = this.trackableActivityFingerprint(
          item.presence
        );
        if (prevFingerprint !== nextFingerprint) {
          this.scheduleRecentActivitiesRefresh(item.userId);
        }
      }
      return;
    }

    this.logger.debug("[Presence] unknown payload shape", payload);
  };

  private onPresenceScheduleUpdate = (payload: any) => {
    const userId = payload?.userId;
    const schedule: PresenceSchedule | null = payload?.schedule ?? null;

    const selfId = this.app.account?.id;
    if (!selfId || !userId) return;

    if (String(userId) === String(selfId)) {
      this.app.presence.setScheduledStatus(schedule);
    }
  };

  private onCustomStatusScheduleUpdate = (payload: any) => {
    const userId = payload?.userId;
    const schedule: CustomStatusSchedule | null = payload?.schedule ?? null;

    const selfId = this.app.account?.id;
    if (!selfId || !userId) return;

    if (String(userId) !== String(selfId)) return;

    this.app.customStatus.setScheduledCustomStatus(schedule);
    this.lastPresenceHash = null;
  };

  private startPresenceLoop() {
    if (this.presenceLoopInterval) return;

    const intervalMs = isElectron ? 5_000 : 15_000;

    const tick = async () => {
      if (!this.socket || this.readyState !== GatewayStatus.OPEN) return;
      if (!this.app.account?.id) return;
      const buildId = ++this.presenceBuildSequence;

      const shareActivity = this.app.settings?.shareActivity !== false;
      const shareRpcPresence = this.app.settings?.shareRpcPresence !== false;
      const previousActivities =
        this.app.presence.get(this.app.account.id)?.activities ?? [];

      if (isElectron) {
        const [baseDraft, rpcActivities, mediaActivity] = await Promise.all([
          buildDesktopPresenceFromProcesses(),
          shareActivity && shareRpcPresence
            ? loadRpcActivities()
            : Promise.resolve([]),
          shareActivity && this.app.settings?.shareMusicActivity !== false
            ? loadMediaActivity(
                this.app.settings?.disabledMusicApps ?? [],
                this.app.customStatus.syncLyrics,
                this.resolveMediaArtwork
              )
            : Promise.resolve(null)
        ]);

        if (buildId !== this.presenceBuildSequence) return;

        const mergedDraft: PresenceUpdateDraft = {
          ...baseDraft,
          device: "desktop",
          activities: mergeActivities({
            processActivities: shareActivity
              ? (baseDraft.activities ?? [])
              : [],
            rpcActivities:
              shareActivity && shareRpcPresence ? rpcActivities : [],
            mediaActivity: shareActivity ? mediaActivity : null,
            customActivity: this.app.customStatus.activity,
            previousActivities: shareActivity ? previousActivities : []
          }),
          status: this.getEffectiveStatus()
        };

        const draftHash = stableStringify(mergedDraft);
        if (this.lastPresenceHash === draftHash) return;
        this.lastPresenceHash = draftHash;

        this.sendPresenceUpdate(mergedDraft);
        return;
      }

      const webDraft: PresenceUpdateDraft = {
        status: this.getEffectiveStatus(),
        device: "web",
        activities: mergeActivities({
          processActivities: [],
          rpcActivities: [],
          mediaActivity: null,
          customActivity: this.app.customStatus.activity,
          previousActivities: shareActivity ? previousActivities : []
        })
      };

      const draftHash = stableStringify(webDraft);
      if (this.lastPresenceHash === draftHash) return;
      this.lastPresenceHash = draftHash;

      this.sendPresenceUpdate(webDraft);
    };

    tick();
    this.presenceLoopInterval = window.setInterval(tick, intervalMs);

    if (
      isElectron &&
      window.api?.presence?.onRpcUpdated &&
      !this.rpcUpdatedUnsub
    ) {
      this.rpcUpdatedUnsub = window.api.presence.onRpcUpdated(() => {
        this.refreshPresenceActivities();
      });
    }

    if (
      isElectron &&
      window.api?.presence?.onMediaUpdated &&
      !this.mediaUpdatedUnsub
    ) {
      this.mediaUpdatedUnsub = window.api.presence.onMediaUpdated(() => {
        this.refreshPresenceActivities();
      });
    }
  }

  private stopPresenceLoop() {
    this.lastPresenceHash = null;
    if (this.presenceLoopInterval) {
      window.clearInterval(this.presenceLoopInterval);
      this.presenceLoopInterval = null;
    }
    if (this.rpcUpdatedUnsub) {
      this.rpcUpdatedUnsub();
      this.rpcUpdatedUnsub = null;
    }

    if (this.mediaUpdatedUnsub) {
      this.mediaUpdatedUnsub();
      this.mediaUpdatedUnsub = null;
    }

    this.lastPresenceHash = null;
  }

  // Space
  private onSpaceCreate = (payload: APISpace) => {
    const space = this.app.spaces.add(payload);
    space.members.addAll(payload.members ?? []);
    for (const channel of payload.channels ?? []) {
      space.addChannel(channel);
    }
    for (const expression of payload.expressions ?? []) {
      space.addExpression(expression);
    }
    this.refetchBridgeList();

    this.app.spaces.setActive(space.id);
    this.app.channels.setPreferredActive();
  };

  private onSpaceDelete = (
    payload: Pick<APISpace, "id"> & { reason?: string }
  ) => {
    const space = this.app.spaces.get(payload.id);
    if (!space) return;
    this.refetchBridgeList();

    if (this.app.voice.currentSpaceId === space.id) {
      void this.app.voice.leave();
    }

    this.app.spaces.remove(space.id);
    this.memberListWindows.delete(space.id);
    this.app.spaces.setPreferredActive();
    this.app.channels.setPreferredActive();

    if (payload.reason === "banned" || payload.reason === "kicked")
      toast.warn(
        payload.reason === "banned"
          ? i18n.t("moderation.youWereBanned", {
              ns: "space",
              name: space.name
            })
          : i18n.t("moderation.youWereKicked", {
              ns: "space",
              name: space.name
            })
      );
  };

  private onSpaceUpdate = (payload: APISpace) => {
    const space = this.app.spaces.get(payload.id);
    if (space) {
      space.update(payload);
      return;
    }

    this.app.spaces.add(payload);
  };

  private isCallShapedPayload(payload: unknown): boolean {
    return (
      !!payload &&
      typeof payload === "object" &&
      ("initiatorId" in payload ||
        "ringing" in payload ||
        "accepted" in payload ||
        "soloTimeoutMs" in payload)
    );
  }

  private onChannelCreate = (payload: APIChannel) => {
    if (this.isCallShapedPayload(payload)) return;

    if (!payload.spaceId) {
      if (
        payload.type !== ChannelType.DM &&
        payload.type !== ChannelType.GroupDM
      ) {
        return;
      }
      this.app.channels.add(payload);
      return;
    }
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    const channel = space.addChannel(payload);
    if (!channel) {
      this.logger.error("Failed to add channel to space");
      return;
    }
  };

  private onChannelUpdate = (payload: APIChannel) => {
    if (this.isCallShapedPayload(payload)) return;

    const isDM =
      payload.type === ChannelType.DM || payload.type === ChannelType.GroupDM;

    if (isDM) {
      const existing = this.app.channels.get(payload.id);
      if (existing) existing.update(payload);
      else this.app.channels.add(payload);

      return;
    }

    if (payload.spaceId == null) {
      const existing = this.app.channels.get(payload.id);
      if (
        existing &&
        (existing.type === ChannelType.DM ||
          existing.type === ChannelType.GroupDM)
      ) {
        existing.update(payload);
      }
      return;
    }

    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.updateChannel(payload);
  };

  private onChannelUpdateBulk = (payload: APIChannel[]) => {
    for (const channel of payload) {
      if (this.isCallShapedPayload(channel)) continue;

      const isDM =
        channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM;

      if (isDM) {
        const existing = this.app.channels.get(channel.id);
        if (existing) existing.update(channel);
        else this.app.channels.add(channel);
        continue;
      }

      if (channel.spaceId == null) {
        const existing = this.app.channels.get(channel.id);
        if (
          existing &&
          (existing.type === ChannelType.DM ||
            existing.type === ChannelType.GroupDM)
        ) {
          existing.update(channel);
        }
        continue;
      }

      const space = this.app.spaces.get(channel.spaceId);
      if (!space) continue;
      space.updateChannel(channel);
    }
  };

  private onThreadUpsert = (payload: APIChannel) => {
    const existing = this.app.channels.get(payload.id);
    if (!existing && payload.thread?.archived) return;
    this.app.channels.upsertThread(payload);
  };

  private onThreadDelete = (payload: Pick<APIChannel, "id">) => {
    this.app.channels.removeThread(payload.id);
  };

  private onSpaceEventUpsert = (payload: APISpaceEvent) => {
    upsertSpaceEventInCache(this.app.queryClient, payload);
  };

  private onSpaceEventDelete = (payload: GatewaySpaceEventDeletePayload) => {
    removeSpaceEventFromCache(
      this.app.queryClient,
      payload.spaceId,
      payload.id
    );
  };

  private onSpaceEventUserAdd = (payload: GatewaySpaceEventUserPayload) => {
    applySpaceEventInterest(
      this.app.queryClient,
      payload,
      true,
      this.app.account?.id
    );
  };

  private onSpaceEventUserRemove = (payload: GatewaySpaceEventUserPayload) => {
    applySpaceEventInterest(
      this.app.queryClient,
      payload,
      false,
      this.app.account?.id
    );
  };

  private onForumUpdate = (payload: APIForum) => {
    this.app.queryClient.setQueryData(
      forumQueryKey(payload.channelId),
      payload
    );
    this.app.channels.pruneForumPostTags(
      payload.channelId,
      payload.tags.map((tag) => tag.id)
    );
  };

  private onThreadMembersUpdate = (
    payload: GatewayThreadMembersUpdatePayload
  ) => {
    const thread = this.app.channels.get(payload.threadId);
    if (!thread) return;
    thread.setThreadMemberCount(payload.memberCount);
    void this.app.queryClient.invalidateQueries({
      queryKey: threadMembersQueryKey(payload.threadId)
    });

    const myId = this.app.account?.id;
    if (!myId) return;
    if (payload.addedUserIds.includes(myId)) thread.setThreadJoined(true);
    if (payload.removedUserIds.includes(myId)) {
      thread.setThreadJoined(false);
      const me = thread.space?.members.me;
      if (thread.isPrivateThread && me && !me.canViewChannel(thread))
        this.app.channels.removeThread(thread.id);
    }
  };

  private onChannelDelete = (payload: Pick<APIChannel, "id" | "spaceId">) => {
    if (this.isCallShapedPayload(payload)) {
      return;
    }

    this.app.channels.removeThreadsOfParent(payload.id);

    if (this.app.voice.currentChannelId === payload.id) {
      void this.app.voice.leave();
    }

    if (!payload.spaceId) {
      const existing = this.app.channels.get(payload.id);
      if (
        existing &&
        (existing.type === ChannelType.DM ||
          existing.type === ChannelType.GroupDM)
      ) {
        this.app.channels.remove(payload.id);
      }
      return;
    }

    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.removeChannel(payload.id);
    if (this.app.channels.activeId === payload.id)
      this.app.channels.setPreferredActive();
  };

  private onChannelRecipientAdd = (payload: {
    channelId: Snowflake;
    userId: Snowflake;
    user: APIUser | null;
  }) => {
    const channel = this.app.channels.get(payload.channelId);
    if (!channel) return;

    const user = payload.user
      ? this.app.users.add(payload.user)
      : this.app.users.get(payload.userId);

    if (!user) return;

    channel.addRecipient(user);
  };

  private onChannelRecipientRemove = (payload: {
    channelId: Snowflake;
    userId: Snowflake;
  }) => {
    const channel = this.app.channels.get(payload.channelId);
    if (!channel) return;

    channel.removeRecipient(payload.userId);

    if (payload.userId === this.app.account?.id) {
      this.app.channels.remove(payload.channelId);
      if (this.app.channels.activeId === payload.channelId)
        this.app.channels.setPreferredActive();
    }
  };

  private onChannelDeleteBulk = (
    payload: Pick<APIChannel, "id" | "spaceId">[]
  ) => {
    if (
      payload.some((channel) => channel.id === this.app.voice.currentChannelId)
    ) {
      void this.app.voice.leave();
    }

    for (const channel of payload) {
      if (!channel.spaceId) continue;
      const space = this.app.spaces.get(channel.spaceId);
      if (!space) continue;
      space.removeChannel(channel.id);
    }

    if (payload.some((channel) => channel.id === this.app.channels.activeId))
      this.app.channels.setPreferredActive();
  };

  private onMessageAck = (payload: {
    channelId: Snowflake;
    lastMessageId: Snowflake;
    lastAckedId?: Snowflake;
    mentionCount: number;
  }) => {
    const readState = this.app.readStates.get(payload.channelId);
    if (readState) {
      readState.update({
        lastMessageId: payload.lastMessageId,
        lastAckedId: payload.lastAckedId ?? payload.lastMessageId,
        mentionCount: payload.mentionCount ?? 0
      });
    } else {
      this.app.readStates.updateLocal(payload.channelId, payload.lastMessageId);
    }
  };

  private onReadStateUpdate = (payload: APIReadState) => {
    const existing = this.app.readStates.get(payload.id);
    if (existing) existing.mergeFromServer(payload);
    else this.app.readStates.addAll([payload]);
  };

  private onSpaceChannelFollowsUpdate = (payload: APISpaceChannelFollows) => {
    this.app.channelFollows.upsert(payload);
  };

  private onSpaceNotificationSettingsUpdate = (
    payload: APISpaceNotificationSettings
  ) => {
    this.app.spaceNotifications.upsert(payload);
  };

  private onMessageAckBulk = (
    payload: ({
      channelId: Snowflake;
      lastMessageId: Snowflake;
      lastAckedId?: Snowflake;
      mentionCount: number;
    } | null)[]
  ) => {
    for (const state of payload) {
      if (!state) continue;
      const readState = this.app.readStates.get(state.channelId);
      if (readState) {
        readState.update({
          lastMessageId: state.lastMessageId,
          lastAckedId: state.lastAckedId ?? state.lastMessageId,
          mentionCount: state.mentionCount ?? 0
        });
      } else {
        this.app.readStates.updateLocal(state.channelId, state.lastMessageId);
      }
    }
  };

  private onInteractionDeferred = (
    payload: GatewayInteractionDeferredPayload
  ) => {
    this.app.commands.handleDeferred(payload);
    this.app.interactions.handleDeferred(payload);
  };

  private onInteractionSuccess = (
    payload: GatewayInteractionSuccessPayload
  ) => {
    this.app.commands.handleAnswered(payload.id);
    this.app.interactions.handleSuccess(payload);
  };

  private onSpaceCommandsUpdate = ({
    spaceId,
    applicationId
  }: GatewaySpaceCommandsUpdatePayload) => {
    const { queryClient, channels } = this.app;
    void queryClient.invalidateQueries({
      queryKey: ["channel-commands"],
      predicate: ({ queryKey }) =>
        channels.get(String(queryKey[1]))?.spaceId === spaceId
    });
    void queryClient.invalidateQueries({
      queryKey: ["space-bot-commands", spaceId, applicationId]
    });
  };

  private onUserCommandsUpdate = ({
    applicationId
  }: GatewayUserCommandsUpdatePayload) => {
    const { queryClient } = this.app;
    void queryClient.invalidateQueries({ queryKey: ["channel-commands"] });
    void queryClient.invalidateQueries({ queryKey: USER_APPS_QUERY_KEY });
    void queryClient.invalidateQueries({
      queryKey: botInstallQueryKey(applicationId)
    });
  };

  private onInteractionAutocomplete = (
    payload: GatewayInteractionAutocompletePayload
  ) => {
    this.app.interactions.handleAutocomplete(payload);
  };

  private onInteractionModalCreate = (
    payload: GatewayInteractionModalCreatePayload
  ) => {
    this.app.commands.handleAnswered(payload.id);
    this.app.interactions.handleModalCreate(payload);
  };

  private onTypingStart = (payload: {
    channelId: Snowflake;
    userId: Snowflake;
  }) => {
    const channel = this.app.channels.get(payload.channelId);
    if (!channel) return;

    const user = this.app.users.get(payload.userId);
    if (!user) return;

    this.app.typing.startedTyping(payload.channelId, payload.userId);
  };

  private mentionKindFor(
    payload: APIMessage,
    channel: Channel
  ): MentionKind | null {
    const accountId = this.app.account?.id;
    const mentions = payload.mentions ?? [];
    if (!accountId || mentions.length === 0) return null;

    if (
      mentions.some(
        (mention) => mention.type === "user" && mention.id === accountId
      )
    )
      return "user";

    const member = this.app.spaces
      .get(channel.spaceId ?? "")
      ?.members.peek(accountId);
    if (
      mentions.some(
        (mention) =>
          mention.type === "role" && (member?.roles?.has(mention.id) ?? false)
      )
    )
      return "role";

    if (mentions.some((mention) => mention.type === "everyone"))
      return "everyone";

    return null;
  }

  private onMessageCreate = async (payload: APIMessage) => {
    let channel = this.app.channels.get(payload.channelId);

    if (!channel) {
      channel = (await this.resolveChannel(payload.channelId)) ?? undefined;
      if (!channel) return;
    }

    if (
      payload.authorId !== this.app.account?.id &&
      this.app.channels.activeId === payload.channelId &&
      !channel.messages.historyWindow &&
      !this.app.settings?.reducedMotion &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      recordIncomingFlight(payload.id);

    if (
      payload.authorId === this.app.account?.id &&
      !this.app.queue.isOwnSend(payload)
    )
      this.app.commands.forgetLastTyped(payload.channelId);

    const message = channel.messages.add(payload);
    this.app.commands.handleMessage(payload);
    if (message.isEphemeral) {
      this.app.typing.stoppedTyping(payload.channelId, payload.authorId);
      return;
    }

    channel.updateLastMessage(message);
    this.app.channels.setForumFirstMessage(payload);
    if (channel.isThread) {
      channel.noteThreadMessage(message.createdAt);
      if (payload.authorId === this.app.account?.id)
        channel.setThreadJoined(true);
    }
    this.app.queue.handleIncomingMessage(payload);
    this.app.typing.stoppedTyping(payload.channelId, payload.authorId);

    // Your own message (echoed back, or sent from another session) is
    // implicitly read by you - advance your read cursor instead of
    // leaving the channel looking unread to yourself.
    if (payload.authorId === this.app.account?.id) {
      void this.app.readStates.ack(payload.channelId, payload.id);
      return;
    }

    const isBlocked = this.app.relationships.hasBlocked(payload.authorId);

    const mentionKind = this.mentionKindFor(payload, channel);
    if (mentionKind && !isBlocked)
      insertMentionIntoCaches(
        this.app.queryClient,
        payload,
        mentionKind,
        channel.spaceId ?? null
      );

    if (this.app.channels.activeId === payload.channelId) {
      void this.app.readStates.ack(payload.channelId, payload.id);
      return;
    }

    if (isBlocked) return;

    const isDM =
      channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM;

    const inHiddenChannel = Boolean(
      channel.spaceId &&
      this.app.channelFollows.isHidden(channel.spaceId, channel)
    );

    const isMentioned = payload.mentions?.some((m) => {
      if (m.type === "user") return m.id === this.app.account?.id;
      if (inHiddenChannel) return false;
      if (m.type === "role") {
        const space = this.app.spaces.get(channel.spaceId ?? "");
        const member = space?.members.peek(this.app.account!.id);
        return member?.roles?.has(m.id) ?? false;
      }
      return m.type === "everyone" || m.type === "here";
    });

    const myStatus = this.app.account
      ? (this.app.presence.get(this.app.account.id)?.status ?? "online")
      : "online";
    const isDnd = myStatus === "dnd";

    // Every DM/GroupDM message is notification-worthy, same as an explicit mention in a space
    if (isDM || isMentioned) {
      const readState = isDM
        ? this.app.readStates.ensure(payload.channelId)
        : this.app.readStates.get(payload.channelId);
      if (readState) {
        readState.incrementMentionCount();
        if (isMentioned) channel.setLastMentionMessage(message);
        if (!isDnd) {
          this.app.sounds.play("message");
          this.showMessageDesktopNotification(message, channel, isDM);
          toast(
            (toastProps) => <MessageToast {...toastProps} data={message} />,
            {
              closeOnClick: true,
              style: {
                maxWidth: "520px",
                width: "100%",
                height: "auto"
              },
              position: "top-right"
            }
          );
        }
      }
    }
  };

  private onMessageUpdate = (payload: APIMessage) => {
    const channel = this.app.channels.get(payload.channelId);
    if (this.app.channels.forumFirstMessages.has(payload.id))
      this.app.channels.setForumFirstMessage(payload);
    if (!channel) return;

    channel.messages.update(payload);
  };

  private onMessageDeleteBulk = (
    payload: Pick<APIMessage, "id" | "channelId">[]
  ) => {
    for (const deleted of payload)
      removeMentionFromCaches(this.app.queryClient, deleted.id);
    const sortMessagesByChannel = payload.reduce(
      (acc, message) => {
        if (!acc[message.channelId]) acc[message.channelId] = [];
        acc[message.channelId].push(message.id);
        return acc;
      },
      {} as Record<string, string[]>
    );

    for (const channelId in sortMessagesByChannel) {
      const channel = this.app.channels.get(channelId);
      if (!channel) continue;

      const messageIds = sortMessagesByChannel[channelId];
      channel.messages.removeBulk(messageIds);
    }
  };

  private onMessageDelete = (payload: Pick<APIMessage, "id" | "channelId">) => {
    removeMentionFromCaches(this.app.queryClient, payload.id);
    this.app.channels.removeForumFirstMessage(payload.id);
    const channel = this.app.channels.get(payload.channelId);
    if (!channel) return;

    const removed = channel.messages.get(payload.id);
    if (channel.isThread && removed && !removed.isEphemeral)
      channel.noteThreadMessageDeleted();
    channel.messages.remove(payload.id);
  };

  private onMessageReactionAdd = (payload: APIMessageReactionEvent) => {
    if (payload.userId === this.app.account?.id) return;

    const channel = this.app.channels.get(payload.channelId);
    const message = channel?.messages.get(payload.messageId);
    message?.handleReactionAdd(payload);
    const firstMessage = this.app.channels.forumFirstMessages.get(
      payload.messageId
    );
    if (firstMessage && firstMessage !== message)
      firstMessage.handleReactionAdd(payload);
  };

  private onMessageReactionRemove = (
    payload: APIMessageReactionRemoveEvent
  ) => {
    if (payload.userId === this.app.account?.id) return;

    const channel = this.app.channels.get(payload.channelId);
    const message = channel?.messages.get(payload.messageId);
    message?.handleReactionRemove(payload);
    const firstMessage = this.app.channels.forumFirstMessages.get(
      payload.messageId
    );
    if (firstMessage && firstMessage !== message)
      firstMessage.handleReactionRemove(payload);
  };

  private onMessageReactionRemoveAll = (
    payload: APIMessageReactionRemoveAllEvent
  ) => {
    const channel = this.app.channels.get(payload.channelId);
    channel?.messages.get(payload.messageId)?.handleReactionRemoveAll(payload);
    this.app.channels.forumFirstMessages
      .get(payload.messageId)
      ?.handleReactionRemoveAll(payload);
  };

  private onMessageReactionRemoveEmoji = (
    payload: APIMessageReactionRemoveEmojiEvent
  ) => {
    const channel = this.app.channels.get(payload.channelId);
    channel?.messages
      .get(payload.messageId)
      ?.handleReactionRemoveEmoji(payload);
    this.app.channels.forumFirstMessages
      .get(payload.messageId)
      ?.handleReactionRemoveEmoji(payload);
  };

  private onUserUpdate = (payload: APIUser | APIPrivateUser) => {
    const isSelf = payload.id === this.app.account?.id;
    if (isSelf && !("email" in payload)) return;

    this.app.users.update(payload);

    if (isSelf) {
      const flags = BitField.fromString(userFlags, payload.flags.toString());

      if (flags.has("Disabled") || flags.has("Deleted")) {
        void this.app.logout();
        return;
      }

      this.app.setUser(payload as APIPrivateUser);
    }
  };

  private onUserSettingsUpdate = (payload: APIUserSettings) => {
    this.app.settings?.update(payload);
  };

  private onUserProfileUpdate = (payload: APIUserProfile) => {
    this.app.profiles.update(payload);
    void this.app.queryClient.invalidateQueries({
      queryKey: ["profile", payload.userId]
    });
    void this.app.queryClient.invalidateQueries({
      queryKey: ["profile-popout", payload.userId]
    });
    void this.app.queryClient.invalidateQueries({
      queryKey: ["profile", payload.userId, "edit"]
    });
  };

  private onInviteCreate = (payload: APIInvite) => {
    // NOTE: since we dont have friend invites yet we just return early
    if (!payload.spaceId || !payload.channelId) return;

    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.addInvite(payload);
  };

  private onInviteUpdate = (payload: APIInvite) => {
    // NOTE: since we dont have friend invites yet we just return early
    if (!payload.spaceId || !payload.channelId) return;

    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.updateInvite(payload);
  };

  private onInviteDelete = (payload: Pick<APIInvite, "spaceId" | "code">) => {
    // NOTE: since we dont have friend invites yet we just return early
    if (!payload.spaceId) return;
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.removeInvite(payload.code);
  };

  private onSpaceMemberAdd = (payload: APISpaceMember) => {
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    if (payload.user) space.members.add(payload);
    else space.members.forgetNonMember(payload.userId);
  };

  private onSpaceMemberUpdate = (payload: APISpaceMember) => {
    this.app.spaces.get(payload.spaceId)?.members.update(payload);
  };

  private onSpaceMemberProfileUpdate = (
    payload: APISpaceMemberProfileUpdateEvent
  ) => {
    void this.app.profiles.onSpaceProfileChanged(
      payload.spaceId,
      payload.userId
    );
    void this.app.queryClient.invalidateQueries({
      queryKey: ["space-profile", payload.spaceId, payload.userId]
    });
  };

  private onSpaceMemberRemove = (
    payload: Pick<APISpaceMember, "spaceId" | "userId"> & {
      reason?: string | null;
    }
  ) => {
    this.app.profiles.forgetSpaceProfile(payload.spaceId, payload.userId);

    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.members.remove(payload.userId);
  };

  private onSpaceMemberListUpdate = (data: MemberListWindowPayload) => {
    if (!this.memberListWindows.has(data.spaceId)) return;
    this.app.spaces.get(data.spaceId)?.applyMemberListWindow(data);
  };

  private onRoleCreate = (role: APIRole) => {
    const space = this.app.spaces.get(role.spaceId);
    if (!space) return;

    space.roles.add(role);
    space.members.all.forEach((member) => member.invalidateChannelPermCache());
  };

  private onRoleUpdate = (role: APIRole) => {
    const space = this.app.spaces.get(role.spaceId);
    if (!space) return;

    space.roles.update(role);
    space.members.all.forEach((member) => member.invalidateChannelPermCache());
  };

  private onRoleDelete = (role: Pick<APIRole, "id" | "spaceId">) => {
    const space = this.app.spaces.get(role.spaceId);
    if (!space) return;

    space.roles.remove(role.id);
    space.members.all.forEach((member) => member.invalidateChannelPermCache());
  };

  private onMemberRoleAdd = (
    payload: Pick<APIMemberRole, "spaceId" | "userId" | "roleId">
  ) => {
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    const member = space.members.peek(payload.userId);
    if (!member) return;

    member.roles.add(payload.roleId);
    member.invalidateChannelPermCache();
  };

  private onMemberRoleRemove = (
    payload: Pick<APIMemberRole, "spaceId" | "userId" | "roleId">
  ) => {
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    const member = space.members.peek(payload.userId);
    if (!member) return;

    member.roles.delete(payload.roleId);
    member.invalidateChannelPermCache();
  };

  private onExpressionCreate = (payload: APIExpression) => {
    if (payload.spaceId) {
      const space = this.app.spaces.get(payload.spaceId);
      if (!space) return;

      space.addExpression(payload);

      return;
    }

    this.app.expressions.add(payload);
  };

  private onVoiceChannelEffectSend = (
    payload: VoiceChannelEffectSendPayload
  ) => {
    this.app.voice.playSoundboardSound(payload);
  };

  private onExpressionUpdate = (payload: APIExpression) => {
    if (payload.spaceId) {
      this.app.spaces.get(payload.spaceId)?.updateExpression(payload);
      return;
    }

    this.app.expressions.get(payload.id)?.update(payload);
  };

  private onExpressionDelete = (
    payload: Pick<APIExpression, "id" | "spaceId">
  ) => {
    if (payload.spaceId) {
      const space = this.app.spaces.get(payload.spaceId);
      if (!space) return;

      space.removeExpression(payload.id);

      return;
    }

    this.app.expressions.remove(payload.id);
  };

  private onRelationshipCreate = (payload: APIRelationship) => {
    const relationship = this.app.relationships.add(payload);
    this.resolveRelationshipUser(relationship.otherUserIdForMe);
  };

  private onRelationshipUpdate = (payload: APIRelationship) => {
    const relationship = this.app.relationships.update(payload);
    this.resolveRelationshipUser(relationship.otherUserIdForMe);
  };

  private resolveRelationshipUser = (userId: Snowflake | null) => {
    if (!userId || this.app.users.has(userId)) return;
    void this.app.users.resolve(userId).catch(() => undefined);
  };

  private onRelationshipDelete = (
    payload: Pick<APIRelationship, "userId" | "otherUserId">
  ) => {
    this.app.relationships.remove(payload.userId, payload.otherUserId);
  };

  private onMinecraftLinkUpdate = (
    payload: {
      minecraftUuid: string;
      minecraftName: string;
      discordId: string | null;
      createdAt: string | Date;
    } | null
  ) => {
    this.app.queryClient.setQueryData(["me", "bridges", "link"], payload);
  };

  private onBridgeMemberAdd = (payload: {
    bridgeId: string;
    name?: string;
    role?: "owner" | "member";
  }) => {
    void this.app.queryClient.invalidateQueries({
      queryKey: ["me", "bridges"]
    });
    if (payload.name) {
      toast.info(
        i18n.t("minecraftBridge.joinedToast", {
          ns: "settings",
          name: payload.name
        })
      );
    }
  };

  private onBridgeMemberRemove = (payload: { bridgeId: string }) => {
    this.app.queryClient.setQueryData<{ id: string }[]>(
      ["me", "bridges"],
      (prev) => (prev ?? []).filter((b) => b.id !== payload.bridgeId)
    );
    this.app.queryClient.removeQueries({
      queryKey: ["me", "bridges", payload.bridgeId]
    });
    this.app.bridgeChat.clear(payload.bridgeId);
    void this.app.queryClient.invalidateQueries({
      queryKey: ["me", "bridges"]
    });
  };

  private markBridgeHubConnected = (bridgeId: string, connected: boolean) => {
    this.app.queryClient.setQueryData(
      ["me", "bridges", bridgeId],
      (old: { hubConnected?: boolean } | undefined) =>
        old ? { ...old, hubConnected: connected } : old
    );
    this.app.queryClient.setQueryData(
      ["me", "bridges"],
      (
        old:
          | { id: string; hubConnected?: boolean; onlineCount?: number }[]
          | undefined
      ) =>
        old?.map((b) =>
          b.id === bridgeId ? { ...b, hubConnected: connected } : b
        )
    );
  };

  private onBridgeChat = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    content: string;
    uuid?: string;
    userId?: string;
    avatarUrl?: string;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add({ ...payload, kind: "chat" });
  };

  private onBridgeJoin = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    uuid?: string;
    userId?: string;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add({ ...payload, kind: "join" });
  };

  private onBridgeLeave = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    uuid?: string;
    userId?: string;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add({ ...payload, kind: "leave" });

    void this.app.queryClient.invalidateQueries({
      queryKey: ["bridges", payload.bridgeId, "inventories", "known"]
    });
  };

  private onBridgeVoiceJoin = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    uuid?: string;
    userId?: string;
    channelName?: string;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add({
      ...payload,
      kind: "voice_join",
      content: payload.channelName
    });
  };

  private onBridgeVoiceLeave = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    uuid?: string;
    userId?: string;
    channelName?: string;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add({
      ...payload,
      kind: "voice_leave",
      content: payload.channelName
    });
  };

  private onBridgeGameEvent = (payload: {
    id: string;
    bridgeId: string;
    serverId: string;
    source: "minecraft" | "discord" | "app";
    name: string;
    uuid?: string;
    userId?: string;
    kind: "death" | "advancement" | "prison";
    content: string;
    advancement?: BridgeAdvancementDetails;
    prison?: BridgePrisonDetails;
    at: string;
  }) => {
    this.markBridgeHubConnected(payload.bridgeId, true);
    this.app.bridgeChat.add(payload);
  };

  private onBridgeServerStatus = (payload: {
    bridgeId: string;
    serverId: string;
    status: BridgeServerStatus | null;
  }) => {
    this.app.queryClient.setQueryData(
      ["me", "bridges", payload.bridgeId],
      (old: { serverStatuses?: BridgeServerStatus[] } | undefined) => {
        if (!old) return old;
        const others = (old.serverStatuses ?? []).filter(
          (status) => status.serverId !== payload.serverId
        );
        return {
          ...old,
          serverStatuses: payload.status ? [...others, payload.status] : others
        };
      }
    );
  };

  lastBridgePairing: {
    bridgeId: string;
    serverId: string;
    count: number;
  } | null = null;

  private onBridgeServersUpdate = (payload: {
    bridgeId: string;
    spaceId: string;
    hubConnected?: boolean;
    pairedServerId?: string;
    bans?: boolean;
    members?: boolean;
    inventories?: boolean;
    created?: boolean;
    deleted?: boolean;
  }) => {
    if (payload.hubConnected !== undefined)
      this.markBridgeHubConnected(payload.bridgeId, payload.hubConnected);
    if (
      !payload.bans &&
      !payload.members &&
      !payload.inventories &&
      !payload.deleted
    )
      void this.app.queryClient.invalidateQueries({
        queryKey: ["me", "bridges", payload.bridgeId],
        exact: true
      });
    void this.app.queryClient.invalidateQueries({
      queryKey: ["space", payload.spaceId, "bridge"],
      exact: true
    });
    if (payload.bans)
      void this.app.queryClient.invalidateQueries({
        queryKey: ["space", payload.spaceId, "bridge", "bans"]
      });
    if (payload.members)
      void this.app.queryClient.invalidateQueries({
        queryKey: ["space", payload.spaceId, "bridge", "members"]
      });
    if (payload.inventories)
      void this.app.queryClient.invalidateQueries({
        queryKey: ["bridges", payload.bridgeId, "inventories"]
      });
    if (payload.created)
      void this.app.queryClient.invalidateQueries({
        queryKey: ["me", "bridges"],
        exact: true
      });
    if (payload.deleted)
      this.onBridgeMemberRemove({ bridgeId: payload.bridgeId });
    if (payload.pairedServerId) {
      this.lastBridgePairing = {
        bridgeId: payload.bridgeId,
        serverId: payload.pairedServerId,
        count: (this.lastBridgePairing?.count ?? 0) + 1
      };
    }
  };

  private onBridgeAck = (payload: {
    bridgeId: string;
    lastAckedId: string;
  }) => {
    this.app.bridgeChat.applyRemoteAck(payload.bridgeId, payload.lastAckedId);
  };

  private refetchBridgeList = () => {
    void this.app.queryClient.invalidateQueries(
      { queryKey: ["me", "bridges"], exact: true },
      { cancelRefetch: false }
    );
  };

  private refetchBridges = () => {
    this.refetchBridgeList();
    void this.app.queryClient.invalidateQueries(
      {
        predicate: ({ queryKey }) =>
          queryKey.length === 3 &&
          queryKey[0] === "me" &&
          queryKey[1] === "bridges" &&
          queryKey[2] !== "link"
      },
      { cancelRefetch: false }
    );
  };

  private onBridgeUpdate = (payload: {
    id: string;
    name: string;
    status: number;
  }) => {
    const apply = <T extends { id: string }>(bridge: T) =>
      bridge.id === payload.id
        ? { ...bridge, name: payload.name, status: payload.status }
        : bridge;

    this.app.queryClient.setQueryData(
      ["me", "bridges"],
      (old: { id: string }[] | undefined) => old?.map(apply)
    );
    this.app.queryClient.setQueryData(
      ["me", "bridges", payload.id],
      (old: { id: string } | undefined) => (old ? apply(old) : old)
    );
  };

  private onBridgePresence = (payload: {
    bridgeId: string;
    players: { uuid: string; name: string; serverId: string }[];
  }) => {
    this.app.bridgeChat.setPlayers(payload.bridgeId, payload.players);
    this.app.queryClient.setQueryData(
      ["me", "bridges"],
      (
        old:
          | { id: string; hubConnected?: boolean; onlineCount?: number }[]
          | undefined
      ) =>
        old?.map((b) =>
          b.id === payload.bridgeId
            ? { ...b, onlineCount: payload.players.length }
            : b
        )
    );
  };

  private onBridgeInventoryUpdate = (
    payload: BridgeInventory & { bridgeId: string }
  ) => {
    const { bridgeId, ...inventory } = payload;
    this.app.queryClient.setQueryData<BridgeInventory[]>(
      inventoryQueryKey(bridgeId, inventory.minecraftUuid),
      (prev) => [
        ...(prev ?? []).filter(
          (entry) => entry.serverId !== inventory.serverId
        ),
        inventory
      ]
    );
  };

  private onBridgeInventoryEdits = (payload: {
    bridgeId: string;
    minecraftUuid: string;
    edits: InventoryEdit[];
    editableServers: string[];
  }) => {
    this.updateInventoryEdits(
      payload.bridgeId,
      payload.minecraftUuid,
      (prev) => ({
        ...prev,
        edits: payload.edits ?? [],
        editableServers: payload.editableServers ?? []
      })
    );
  };

  private onBridgeInventoryEditUpdate = ({
    bridgeId,
    minecraftUuid,
    edits,
    inventory
  }: {
    bridgeId: string;
    minecraftUuid: string;
    edits: InventoryEdit[];
    inventory?: BridgeInventory & { bridgeId: string };
  }) => {
    notifyManager.batch(() => {
      if (inventory) this.onBridgeInventoryUpdate(inventory);
      if (edits.length > 0) {
        this.updateInventoryEdits(bridgeId, minecraftUuid, (prev) =>
          applyEditUpdates(prev, edits)
        );
      }
    });
  };

  private onSpaceBanAdd = (payload: APISpaceBan) => {
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.addBan(payload);
  };

  private onSpaceBanRemove = (
    payload: Pick<APISpaceBan, "spaceId" | "userId">
  ) => {
    const space = this.app.spaces.get(payload.spaceId);
    if (!space) return;

    space.removeBan(payload.userId);
  };

  private onPostCreate = (payload: APIPost) => {
    this.app.posts.add(payload);
  };

  private onPostUpdate = (payload: APIPost) => {
    this.app.posts.update(payload);
  };

  private onPostDelete = (payload: Pick<APIPost, "id">) => {
    this.app.posts.remove(payload.id);
  };

  private onPostCommentCreate = (payload: APIPostComment) => {
    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    const alreadyHave = post.comments.has(payload.id);
    post.comments.add(payload);
    if (!alreadyHave) post.bumpCommentCount(1);
  };

  private onPostCommentUpdate = (payload: APIPostComment) => {
    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    post.comments.update(payload);
  };

  private onPostCommentDelete = (
    payload: Pick<APIPostComment, "id" | "postId">
  ) => {
    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    if (post.comments.has(payload.id)) post.bumpCommentCount(-1);
    post.comments.remove(payload.id);
  };

  private onPostLikeAdd = (payload: { postId: string; userId: string }) => {
    if (payload.userId === this.app.account?.id) return;

    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    post.bumpLikeCount(1);
  };

  private onPostLikeRemove = (payload: { postId: string; userId: string }) => {
    if (payload.userId === this.app.account?.id) return;

    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    post.bumpLikeCount(-1);
  };

  private onPostShareAdd = (payload: { postId: string; userId: string }) => {
    if (payload.userId === this.app.account?.id) return;

    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    post.bumpShareCount(1);
  };

  private onPostShareRemove = (payload: { postId: string; userId: string }) => {
    if (payload.userId === this.app.account?.id) return;

    const post = this.app.posts.get(payload.postId);
    if (!post) return;

    post.bumpShareCount(-1);
  };

  private onMessageBookmarkDelete = (payload: { messageId: string }) => {
    this.app.bookmarks.markRemoved(payload.messageId);
  };

  private onMessageBookmarkCreate = (payload: APIMessageBookmark) => {
    this.app.bookmarks.markAdded(payload.messageId);
    void this.app.queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
  };

  private onMessageReminderUpdate = (payload: APIMessageReminder) => {
    const previous = this.app.reminders.get(payload.messageId);
    this.app.reminders.upsert(payload);
    void this.app.queryClient.invalidateQueries({ queryKey: ["reminders"] });

    const justFired = payload.firedAt !== null && !previous?.firedAt;
    if (justFired) this.announceReminder();
  };

  private onMessageReminderDelete = (payload: { messageId: string }) => {
    this.app.reminders.remove(payload.messageId);
  };

  private onScheduledMessageUpdate = (payload: APIScheduledMessage) => {
    const previous = this.app.scheduledMessages.get(payload.id);
    this.app.scheduledMessages.upsert(payload);

    const justFailed =
      payload.status === "failed" && previous?.status !== "failed";
    if (justFailed)
      toast.error(
        i18n.t("common:notifications.scheduledFailed", {
          reason: payload.failureReason ?? ""
        })
      );
  };

  private onScheduledMessageDelete = (payload: { id: string }) => {
    this.app.scheduledMessages.remove(payload.id);
  };

  private onNotificationCreate = (payload: APINotification) => {
    this.app.notifications.handleCreate(payload);
    this.showInboxDesktopNotification(payload);
    if (payload.type === "theme_font_removed")
      toast.info(themeFontRemovedText(payload, i18n.t));
    if (payload.type === "cosmetic_removed")
      toast.info(cosmeticRemovedText(payload, i18n.t));
  };

  private showMessageDesktopNotification(
    message: Message,
    channel: Channel,
    isDirect: boolean
  ) {
    const authorName =
      message.member?.displayName ||
      message.author?.displayName ||
      i18n.t("chat:unknownUser");
    const location = isDirect
      ? channel.name
      : `#${markdownToPlainText(channel.name)}${channel.space ? `, ${channel.space.name}` : ""}`;
    const plainContent = plainMessagePreview(
      (message.content ?? "").replace(/<@!?(\d+)>|<@&(\d+)>/g, ""),
      this.app,
      i18n.t,
      i18n.language
    ).trim();

    const title = location ? `${authorName} (${location})` : authorName;
    const body = plainContent || i18n.t("common:notifications.sentAttachment");

    this.app.desktopNotifications.show({
      title,
      body,
      tag: channel.id,
      channelId: channel.id,
      messageId: message.id
    });

    const overlayPreview =
      plainContent.length > 400
        ? `${plainContent.slice(0, 400)}…`
        : plainContent;

    if (shouldSendOverlayToast(this.app.overlay.toasts, isDirect))
      sendOverlayToast({
        id: message.id,
        authorName,
        location: isDirect ? null : location || null,
        body: overlayPreview || i18n.t("chat:toast.onlyMentioned"),
        avatarUrl: resolveOverlayAvatarUrl(message.member, message.author),
        channelId: channel.id,
        messageId: message.id
      });
  }

  private showInboxDesktopNotification(notification: APINotification) {
    const location = notification.channelId
      ? channelLocationLabel(
          this.app.channels.get(notification.channelId),
          i18n.t
        )
      : "";

    const content = (() => {
      switch (notification.type) {
        case "reminder":
          return {
            title: i18n.t("common:notifications.reminders"),
            body: i18n.t("common:notifications.reminderEntry", { location })
          };
        case "scheduled_failed":
          return {
            title: i18n.t("common:notifications.scheduled"),
            body: i18n.t("common:notifications.scheduledFailedEntry", {
              location,
              reason: notification.data.reason ?? ""
            })
          };
        case "friend_accepted": {
          const actor = notification.actorId
            ? this.app.users.get(notification.actorId)
            : undefined;
          if (!actor) return null;
          return {
            title: i18n.t("common:notifications.forYou"),
            body: i18n.t("common:notifications.acceptedFriend", {
              name: actor.displayName
            })
          };
        }
        case "space_flag_granted":
        case "space_flag_revoked":
        case "space_vanity_changed":
        case "space_partner_rejected":
        case "space_discovery_approved":
        case "space_discovery_rejected":
        case "space_discovery_delisted":
        case "space_discovery_application":
          return {
            title: i18n.t("common:notifications.forYou"),
            body: spaceNotificationText(notification, i18n.t)
          };
        case "theme_font_removed":
          return {
            title: i18n.t("common:notifications.forYou"),
            body: themeFontRemovedText(notification, i18n.t)
          };
        case "cosmetic_removed":
          return {
            title: i18n.t("common:notifications.forYou"),
            body: cosmeticRemovedText(notification, i18n.t)
          };
        case "space_event_started":
          return {
            title:
              notification.data.eventName ??
              i18n.t("common:notifications.forYou"),
            body: spaceEventStartedText(notification, i18n.t)
          };
        case "child_safety_alert":
          return {
            title: i18n.t("common:notifications.forYou"),
            body: childSafetyAlertText(notification, i18n.t)
          };
        case "safety_media_removed":
        case "safety_post_marked_nsfw":
        case "safety_media_review":
        case "safety_media_cleared":
        case "safety_staff_alert":
          return {
            title: i18n.t("common:notifications.forYou"),
            body: safetyNotificationText(notification, i18n.t)
          };
        case "scheduled_sent":
          return null;
      }
    })();

    if (!content) return;

    this.app.desktopNotifications.show({
      ...content,
      tag: `inbox-${notification.id}`,
      channelId: notification.channelId,
      messageId: notification.messageId
    });
  }

  private onNotificationRead = (payload: { ids: string[]; readAt: string }) => {
    this.app.notifications.handleRead(payload.ids, payload.readAt);
  };

  private onNotificationDelete = (payload: { id: string }) => {
    this.app.notifications.handleDelete(payload.id);
  };

  private onMentionDismiss = (payload: { messageId: string }) => {
    removeMentionFromCaches(this.app.queryClient, payload.messageId);
  };

  private onMentionsCleared = () => {
    clearMentionCaches(this.app.queryClient);
  };

  private announceReminder() {
    const myStatus = this.app.account
      ? (this.app.presence.get(this.app.account.id)?.status ?? "online")
      : "online";
    if (myStatus === "dnd") return;

    this.app.sounds.play("message");
    toast.info(i18n.t("common:notifications.reminderDue"), {
      position: "top-right"
    });
  }
}
