import { LinkResolverStore } from "./LinkResolver.store";
import { Logger } from "@mutualzz/logger";
import {
  GatewayCloseCodes,
  type APIClientVersions,
  type APIPrivateUser,
  type APISpacePartial,
  type APIUserSettings,
  type AppMode
} from "@mutualzz/types";
import { QueryClient } from "@tanstack/react-query";
import { isElectron } from "@utils/index";
import { makeAutoObservable, reaction, runInAction } from "mobx";
import { makePersistable } from "mobx-persist-store";
import { version as packageVersion } from "../../../../package.json";
import { AccountStore } from "./Account.store";
import { AccountSettingsStore } from "./AccountSettings.store";
import { ChannelStore } from "./Channel.store";
import { DraftStore } from "./Draft.store";
import { GatewayStore } from "./Gateway.store";
import { CommandStore } from "./Command.store";
import { InteractionStore } from "./Interaction.store";
import { MessageQueue } from "./MessageQueue.store";
import { REST } from "./REST.store";
import { SpaceStore } from "./Space.store";
import { ThemeStore } from "./Theme.store";
import { CosmeticStore } from "./Cosmetic.store";
import { CosmeticCreatorStore } from "./CosmeticCreator.store";
import { UpdaterStore } from "./Updater.store";
import { UserStore } from "./User.store";
import { ThemeCreatorStore } from "@stores/ThemeCreator.store";
import { NavigationStore } from "@stores/Navigation.store";
import { PresenceStore } from "@stores/Presence.store";
import { CustomStatusStore } from "@stores/CustomStatus.store";
import { VoiceStore } from "@stores/Voice.store";
import { VoiceStatesStore } from "@stores/VoiceStates.store";
import { ExpressionsStore } from "@stores/Expressions.store";
import { CallStore } from "@stores/Call.store";
import { CallStageStore } from "@stores/CallStage.store";
import type { CallPlayerCorner } from "@components/Call/player/callPlayer.utils";
import { SoundStore } from "@stores/Sound.store";
import { webTokenStorage } from "@storages/webTokenStorage";
import type { TokenStorage } from "@app-types";
import { electronTokenStorage } from "@storages/electronTokenStorage";
import { RelationshipStore } from "@stores/Relationship.store";
import { ProfileStore } from "@stores/Profile.store";
import { getPrefersDark } from "@hooks/usePrefersDark";
import { ReadStateStore } from "@stores/ReadState.store";
import { TypingStore } from "@stores/Typing.store";
import { AnnouncerStore } from "@stores/Announcer.store";
import type { Message } from "@stores/objects/Message";
import { PostStore } from "@stores/Post.store";
import { SpaceNotificationSettingsStore } from "@stores/SpaceNotificationSettings.store";
import { SpaceChannelFollowsStore } from "@stores/SpaceChannelFollows.store";
import { BridgeChatStore } from "@stores/BridgeChat.store";
import {
  normalizeKeyboardShortcut,
  pruneKeyboardShortcutOverrides,
  type KeyboardShortcutId
} from "@utils/keyboardShortcuts";
import { applyChatFontScale } from "@utils/chatFontScale";
import { applyMessageLayout } from "@utils/messageLayout";
import { applyUiDensity } from "@mutualzz/ui-core";
import {
  BookmarkStore,
  type InboxStoreDeps,
  NotificationStore,
  ReminderStore,
  ScheduledMessageStore
} from "@mutualzz/client";
import { toast } from "react-toastify";
import type { InboxTab } from "@components/NotificationCenter/InboxParts";
import type { OverlaySettings } from "@overlay/types";
import type { BotInviteSearch } from "@utils/botInvite";
import { DEFAULT_OVERLAY_SETTINGS } from "@utils/overlay";
import { DesktopNotificationStore } from "./DesktopNotification.store";
import type { FetchedSpaceMember } from "./SpaceMember.store";
import { isNewerVersion } from "@utils/isNewerVersion";

const MEMBER_SWEEP_INTERVAL_MS = 5 * 60_000;
const MUTUAL_SEARCH_DEBOUNCE_MS = 250;

const prefersDark = getPrefersDark();

export class AppStore {
  isGatewayReady = false;
  gatewayAllowed = false;
  hasBootstrapped = false;
  isAppLoading = true;
  hideSwitcher = false;
  token: string | null = null;
  account: AccountStore | null = null;
  presence = new PresenceStore();
  customStatus = new CustomStatusStore();
  channels = new ChannelStore(this);
  gateway = new GatewayStore(this);
  expressions = new ExpressionsStore(this);
  drafts = new DraftStore();
  navigation = new NavigationStore(this);
  spaces = new SpaceStore(this);
  relationships = new RelationshipStore(this);
  queue = new MessageQueue(this);
  commands = new CommandStore(this);
  interactions = new InteractionStore(this);
  themes = new ThemeStore(this);
  cosmetics = new CosmeticStore(this);
  cosmeticCreator = new CosmeticCreatorStore();
  themeCreator = new ThemeCreatorStore(prefersDark);
  rest = new REST();
  typing = new TypingStore(this);
  users = new UserStore(this);
  profiles = new ProfileStore(this);
  posts = new PostStore(this);
  private readonly inboxDeps: InboxStoreDeps = {
    gateway: () => this.gateway,
    showError: (message) => toast.error(message)
  };
  bookmarks = new BookmarkStore(this.inboxDeps);
  linkResolver = new LinkResolverStore(this);
  announcer = new AnnouncerStore();
  reminders = new ReminderStore(this.inboxDeps);
  scheduledMessages = new ScheduledMessageStore(this.inboxDeps);
  notifications = new NotificationStore(this.inboxDeps);
  desktopNotifications = new DesktopNotificationStore(this);
  bridgeChat = new BridgeChatStore();
  updater: UpdaterStore | null = null;
  updateRequired = false;
  settings: AccountSettingsStore | null = null;
  mode: AppMode | null = null;
  readStates = new ReadStateStore(this);
  spaceNotifications = new SpaceNotificationSettingsStore(this);
  channelFollows = new SpaceChannelFollowsStore(this);
  joiningSpace?: APISpacePartial | null = null;
  joiningInviteCode?: string | null = null;
  pendingBotInvite: BotInviteSearch | null = null;
  onboardingSpaceId: string | null = null;
  queryClient: QueryClient;
  memberListVisible = true;
  openThreadId: string | null = null;
  voiceChatVisible = false;
  dontShowLinkWarning = false;
  confirmDeletes = true;

  channelListWidth = 320;
  dmChannelListWidth = 320;
  feedSidebarWidth = 320;
  voiceChatWidth = 500;
  threadPanelWidth = 440;
  dmCallViewHeight = 260;
  dmCallVideoHeight = 480;
  callPlayerCorner: CallPlayerCorner = "bottomRight";

  voice = new VoiceStore(this);
  voiceStates = new VoiceStatesStore(this);
  calls = new CallStore(this);
  callStage = new CallStageStore(this);
  sounds = new SoundStore(this);

  versions: {
    app: string | null;
  } = {
    app: packageVersion
  };

  readonly tokenStorage: TokenStorage;
  composerCount = 0;
  replyingTo: Message | null = null;
  reactionPickerMessageId: string | null = null;
  replyMention = true;
  jumpToMessage: { channelId: string; messageId: string } | null = null;
  badgeColor = "#e03131";
  keyboardShortcuts: Partial<Record<KeyboardShortcutId, string>> = {};
  globalShortcutFailures: KeyboardShortcutId[] = [];
  voiceShortcutsWorkEverywhere = false;
  overlaySettings: Partial<OverlaySettings> = {};
  private badgeWatchDispose: (() => void) | null = null;
  private memberSweepTimer: ReturnType<typeof setInterval> | null = null;
  private mutualSearchTimer: ReturnType<typeof setTimeout> | null = null;
  mutualMemberSearchVersion = 0;
  inboxRequestedTab: InboxTab | null = null;
  private readonly logger = new Logger({
    tag: "AppStore"
  });

  constructor() {
    if (isElectron && !import.meta.env.DEV) this.updater = new UpdaterStore();

    makeAutoObservable(this, {}, { autoBind: true });

    this.queryClient = new QueryClient();

    makePersistable(this, {
      name: "AppStoreTransient",
      properties: ["joiningSpace", "joiningInviteCode", "pendingBotInvite"],
      storage: localStorage,
      expireIn: 15 * 60 * 1000,
      removeOnExpiration: true
    });

    makePersistable(this, {
      name: "AppStore",
      properties: [
        "memberListVisible",
        "dontShowLinkWarning",
        "confirmDeletes",
        "channelListWidth",
        "dmChannelListWidth",
        "feedSidebarWidth",
        "badgeColor",
        "voiceChatWidth",
        "threadPanelWidth",
        "dmCallViewHeight",
        "dmCallVideoHeight",
        "callPlayerCorner",
        "keyboardShortcuts",
        "voiceShortcutsWorkEverywhere",
        "overlaySettings",
        "onboardingSpaceId"
      ],
      storage: localStorage
    }).then(this.cleanUpKeyboardShortcuts);

    this.tokenStorage = isElectron ? electronTokenStorage : webTokenStorage;

    reaction(
      () => this.settings?.chatFontScale ?? 1,
      (scale) => applyChatFontScale(scale),
      { fireImmediately: true }
    );

    reaction(
      () => ({
        messageDisplay: this.settings?.messageDisplay ?? "default",
        uiDensity: this.settings?.uiDensity ?? "default"
      }),
      ({ messageDisplay, uiDensity }) => {
        applyMessageLayout(messageDisplay, uiDensity);
        applyUiDensity(uiDensity);
      },
      { fireImmediately: true }
    );
  }

  get composerVisible() {
    return this.composerCount > 0;
  }

  get targetMode(): AppMode {
    if (this.mode === "feed") return "spaces";
    if (this.mode === "spaces") return "feed";
    return "spaces";
  }

  get isReady() {
    if (this.isAppLoading) return false;
    if (!this.token) return true;
    return this.hasBootstrapped || this.isGatewayReady;
  }

  get needsOnboarding() {
    return (this.settings?.onboardingStep ?? null) !== null;
  }

  setBadgeColor(color: string) {
    this.badgeColor = color;
  }

  setKeyboardShortcut(id: KeyboardShortcutId, hotkey: string) {
    this.keyboardShortcuts = pruneKeyboardShortcutOverrides({
      ...this.keyboardShortcuts,
      [id]: hotkey.trim() ? normalizeKeyboardShortcut(hotkey) : ""
    });
  }

  resetKeyboardShortcut(id: KeyboardShortcutId) {
    this.keyboardShortcuts = pruneKeyboardShortcutOverrides({
      ...this.keyboardShortcuts,
      [id]: undefined
    });
  }

  resetKeyboardShortcuts() {
    this.keyboardShortcuts = {};
  }

  setGlobalShortcutFailures(ids: KeyboardShortcutId[]) {
    this.globalShortcutFailures = ids;
  }

  setVoiceShortcutsWorkEverywhere(enabled: boolean) {
    this.voiceShortcutsWorkEverywhere = enabled;
  }

  get overlay(): OverlaySettings {
    return { ...DEFAULT_OVERLAY_SETTINGS, ...this.overlaySettings };
  }

  setOverlaySettings(changes: Partial<OverlaySettings>) {
    this.overlaySettings = { ...this.overlaySettings, ...changes };
  }

  resetOverlayHotkey() {
    const { hotkey: _removedHotkey, ...rest } = this.overlaySettings;
    this.overlaySettings = rest;
  }

  cleanUpKeyboardShortcuts() {
    this.keyboardShortcuts = pruneKeyboardShortcutOverrides(
      this.keyboardShortcuts
    );
  }

  public startBadgeWatch() {
    this.stopBadgeWatch();
    this.badgeWatchDispose = reaction(
      () =>
        [
          [...this.channels.all].reduce((acc, ch) => {
            return acc + (this.readStates.get(ch.id)?.displayMentionCount ?? 0);
          }, 0),
          this.badgeColor
        ] as const,
      ([total, color]) => {
        window.api?.badge?.set(total, color);
      },
      { fireImmediately: true }
    );
  }

  public stopBadgeWatch() {
    this.badgeWatchDispose?.();
    this.badgeWatchDispose = null;
  }

  public startMemberSweep() {
    this.stopMemberSweep();
    this.memberSweepTimer = setInterval(() => {
      for (const space of this.spaces.all) space.sweepMembers();
    }, MEMBER_SWEEP_INTERVAL_MS);
  }

  public stopMemberSweep() {
    if (this.memberSweepTimer) clearInterval(this.memberSweepTimer);
    this.memberSweepTimer = null;
  }

  searchMutualMembers(query: string) {
    const normalizedQuery = query.trim().toLowerCase().slice(0, 32);
    if (this.mutualSearchTimer) clearTimeout(this.mutualSearchTimer);
    this.mutualSearchTimer = null;
    if (!normalizedQuery) return;

    this.mutualSearchTimer = setTimeout(() => {
      this.mutualSearchTimer = null;
      void this.gateway
        .requestSpaceMembers(null, { query: normalizedQuery })
        .then((ack) => {
          if (!ack.ok) return;
          runInAction(() => {
            const membersBySpace = new Map<string, FetchedSpaceMember[]>();
            for (const member of ack.members) {
              const spaceMembers = membersBySpace.get(member.spaceId) ?? [];
              spaceMembers.push(member);
              membersBySpace.set(member.spaceId, spaceMembers);
            }
            for (const [spaceId, members] of membersBySpace)
              this.spaces.get(spaceId)?.members.receive(members);
            this.mutualMemberSearchVersion++;
          });
        });
    }, MUTUAL_SEARCH_DEBOUNCE_MS);
  }

  getSuggestedGroupDMRecipients() {
    const relationships = new Set(
      this.relationships.all
        .map((rel) => rel.otherUser)
        .filter((user) => !!user)
    );

    const otherUsers = new Set(
      this.channels.dms.flatMap(
        (dm) =>
          dm.recipients?.filter((rcp) => rcp.id !== this.account?.id) ?? []
      ) ?? []
    );

    const mutualSpaceUsers = new Set(
      this.spaces.all.flatMap((space) =>
        space.members.all
          .map((member) => member.user)
          .filter((user) => !!user)
          .filter((user) => user.id !== this.account?.id)
      )
    );

    return Array.from(
      new Set([...relationships, ...otherUsers, ...mutualSpaceUsers])
    );
  }

  popComposer() {
    this.composerCount = Math.max(0, this.composerCount - 1);
  }

  pushComposer() {
    this.composerCount = Math.max(0, this.composerCount) + 1;
  }

  requestReactionPicker(messageId: string) {
    this.reactionPickerMessageId = messageId;
  }

  clearReactionPickerRequest() {
    this.reactionPickerMessageId = null;
  }

  setReplyingTo(message: Message | null) {
    this.replyingTo = message;
    if (message) {
      this.replyMention = this.settings?.replyWithMention ?? true;
    }
  }

  setReplyMention(val: boolean) {
    this.replyMention = val;
  }

  openInbox(tab: InboxTab) {
    this.inboxRequestedTab = tab;
  }

  clearInboxRequest() {
    this.inboxRequestedTab = null;
  }

  requestJumpToMessage(channelId: string, messageId: string) {
    this.jumpToMessage = { channelId, messageId };
  }

  clearJumpToMessage() {
    this.jumpToMessage = null;
  }

  setDmChannelListWidth(value: number) {
    this.dmChannelListWidth = Math.min(480, Math.max(320, value));
  }

  setFeedSidebarWidth(value: number) {
    this.feedSidebarWidth = Math.min(480, Math.max(320, value));
  }

  setVoiceChatVisible(visible: boolean) {
    this.voiceChatVisible = visible;
  }

  setVoiceChatWidth(width: number) {
    this.voiceChatWidth = Math.min(1000, Math.max(380, width));
  }

  setThreadPanelWidth(width: number) {
    this.threadPanelWidth = Math.min(900, Math.max(340, width));
  }

  resetThreadPanelWidth() {
    this.threadPanelWidth = 440;
  }

  resetVoiceChatWidth() {
    this.voiceChatWidth = 500;
  }

  setDmCallViewHeight(height: number) {
    this.dmCallViewHeight = Math.min(560, Math.max(200, height));
  }

  setDmCallVideoHeight(height: number) {
    this.dmCallVideoHeight = Math.min(1200, Math.max(280, height));
  }

  setCallPlayerCorner(corner: CallPlayerCorner) {
    this.callPlayerCorner = corner;
  }

  setChannelListWidth(width: number) {
    this.channelListWidth = Math.min(480, Math.max(320, width));
  }

  setConfirmDeletes(value: boolean) {
    this.confirmDeletes = value;
  }

  setDontShowLinkWarning(val: boolean) {
    this.dontShowLinkWarning = val;
  }

  setOnboardingSpace(spaceId: string | null) {
    this.onboardingSpaceId = spaceId;
  }

  setPendingBotInvite(search: BotInviteSearch | null) {
    this.pendingBotInvite = search;
  }

  setJoining(code?: string | null, space?: APISpacePartial | null) {
    this.joiningSpace = space;
    this.joiningInviteCode = code;
  }

  toggleMemberList() {
    this.memberListVisible = !this.memberListVisible;
  }

  setOpenThreadId(threadId: string | null) {
    this.openThreadId = threadId;
  }

  setMemberListVisible(visible: boolean) {
    this.memberListVisible = visible;
  }

  resetChannelListWidth() {
    this.channelListWidth = 320;
  }

  resetDmChannelListWidth() {
    this.dmChannelListWidth = 320;
  }

  resetFeedSidebarWidth() {
    this.feedSidebarWidth = 320;
  }

  resetCollapsedCategories() {
    this.channels.resetCollapsedCategories();
  }

  setMode(mode: AppMode) {
    this.mode = mode;
  }

  resetMode() {
    this.mode = null;
  }

  setHideSwitcher(val: boolean) {
    this.hideSwitcher = val;
  }

  setUser(user: APIPrivateUser, settings?: APIUserSettings) {
    this.account = new AccountStore(this, user);
    if (settings) {
      const isInitialSettings = !this.settings;
      const pending = this.settings?.getPendingOverrides();
      this.settings?.dispose();
      const next = new AccountSettingsStore(this, settings);
      if (pending) next.applyLocalOverrides(pending);
      this.settings = next;
      this.replyMention = next.replyWithMention;
      if (isInitialSettings) {
        this.memberListVisible = next.defaultMemberListVisible;
      }
    }
  }

  allowGateway() {
    this.gatewayAllowed = true;
  }

  setGatewayReady(ready: boolean) {
    this.isGatewayReady = ready;
    if (ready && this.token) this.hasBootstrapped = true;
  }

  setAppLoading(loading: boolean) {
    this.isAppLoading = loading;
  }

  async setToken(token: string) {
    try {
      await this.tokenStorage.set(token);
      runInAction(() => {
        this.token = token;
      });
      this.rest.setToken(token);
    } catch (err) {
      this.logger.error("Failed to persist token", err);
    }
  }

  async loadToken() {
    try {
      const token = await this.tokenStorage.get();

      if (token) {
        runInAction(() => {
          this.token = token;
        });
        this.rest.setToken(token);
        this.logger.debug("Token loaded from storage");
      } else {
        this.logger.warn("No token found in storage");
      }
    } catch (err) {
      this.logger.error("Failed to load token", err);
    } finally {
      if (!this.token) {
        this.setGatewayReady(true);
      }
    }
  }

  async logout() {
    try {
      await this.rest.post("auth/logout");
    } catch (err) {
      this.logger.warn("Failed to revoke session on logout", err);
    }

    this.stopBadgeWatch();
    this.stopMemberSweep();
    await this.tokenStorage.delete();

    runInAction(() => {
      this.token = null;
      this.isAppLoading = false;
      this.isGatewayReady = true;
      this.hasBootstrapped = false;
      this.account = null;
      this.mode = null;
      this.onboardingSpaceId = null;
      this.keyboardShortcuts = {};
      this.voiceShortcutsWorkEverywhere = false;
      this.overlaySettings = {};
      this.badgeColor = "#e03131";
      this.memberListVisible = true;

      if (this.settings) this.settings.dispose();
      this.settings = null;
    });

    applyChatFontScale(1);
    applyMessageLayout("default", "default");
    applyUiDensity("default");

    this.rest.setToken(null);
    this.themes.reset();

    await this.voice.leave();
    this.voice.reset();
    await this.gateway.disconnect();

    runInAction(() => {
      this.customStatus.clear();
      this.presence.clear();
      this.profiles.clear();
      this.bridgeChat.clearAll();

      this.channels.clear();
      this.expressions.clear();
      this.drafts.clear();
      this.navigation.clear();
      this.spaces.clear();
      this.spaceNotifications.clear();
      this.channelFollows.clear();
      this.bookmarks.clear();
      this.linkResolver.clear();
      this.reminders.clear();
      this.scheduledMessages.clear();
      this.notifications.clear();
      this.relationships.clear();
      this.queue.clear();
      this.commands.clear();
      this.interactions.clear();
      this.themes.clear();
      this.cosmetics.clear();
      this.themeCreator.resetToBaseTheme();
      this.themeCreator.setSpaceId(null);
      this.users.clear();
      this.posts.clear();
      this.spaces.unsetActive();
      this.spaces.setMostRecentSpace(null);
      this.channels.unsetActive?.();

      this.isAppLoading = false;
      this.isGatewayReady = true;
    });

    await this.queryClient.cancelQueries();
    this.queryClient.clear();
    this.queryClient.removeQueries();
    this.queryClient.getMutationCache().clear();

    localStorage.removeItem("AppStore");
    localStorage.removeItem("AppStoreTransient");
    localStorage.removeItem("SpaceStore");
    localStorage.removeItem("PresenceStore");
    localStorage.removeItem("NavigationStore");
  }

  async checkClientVersion() {
    try {
      const { desktop } =
        await this.rest.get<APIClientVersions>("client-versions");
      const updateRequired =
        desktop.minimum !== null &&
        isNewerVersion(desktop.minimum, packageVersion);

      if (!updateRequired) {
        if (this.updateRequired) window.location.reload();
        return;
      }

      runInAction(() => {
        this.updateRequired = true;
      });

      const stage = this.updater?.stage;
      if (stage === "idle" || stage === "error")
        void this.updater?.checkForUpdates();

      await this.gateway.disconnect(
        GatewayCloseCodes.NotAuthenticated,
        "update required"
      );
    } catch (error) {
      this.logger.debug("Failed to check the minimum version", error);
    }
  }

  async loadSettings() {
    if (this.updater) {
      void this.updater.startAutoChecker();
    }
    if (this.settings) this.settings.startSyncing();
    await this.loadToken();

    this.versions = {
      app: packageVersion
    };

    if (window.api) {
      try {
        this.versions = {
          app: await window.api.app.getVersion()
        };
      } catch (err) {
        this.logger.error("Failed to load version", err);
      }
    }

    this.setAppLoading(false);
  }
}
