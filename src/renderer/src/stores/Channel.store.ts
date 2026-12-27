import type {
  APIForumPostCreated,
  APIMessage,
  APIThreadList,
  APIThreadMember,
  Snowflake
} from "@mutualzz/types";
import { type APIChannel, ChannelType, ReadStateType } from "@mutualzz/types";
import { makeAutoObservable, observable, type ObservableMap } from "mobx";
import { makePersistable } from "mobx-persist-store";
import type { AppStore } from "./App.store";
import { Channel } from "./objects/Channel";
import { Message } from "./objects/Message";
import { Logger } from "@mutualzz/logger";

export interface OpenGroupDMOptions {
  recipientIds: Snowflake[];
  name?: string;
  iconFile?: File | null;
  rounded?: boolean;
}

export class ChannelStore {
  collapsedCategories: ObservableMap<string, Set<string>>; // Space -> Set of collapsed category IDs

  activeId: Snowflake | null = null;
  mostRecentBySpace: ObservableMap<string, Snowflake | null> = observable.map();
  private readonly channels: ObservableMap<string, Channel>;
  readonly forumFirstMessages: ObservableMap<Snowflake, Message> =
    observable.map();

  private readonly logger = new Logger({
    tag: "ChannelStore"
  });

  constructor(private readonly app: AppStore) {
    this.channels = observable.map();
    this.collapsedCategories = observable.map();

    makeAutoObservable(this, {}, { autoBind: true });

    makePersistable(this, {
      name: "ChannelStore",
      properties: [
        {
          key: "collapsedCategories",
          serialize: (map: ObservableMap<string, Set<string>>) => {
            const obj: Record<string, string[]> = {};
            map.forEach((set, key) => {
              obj[key] = Array.from(set);
            });
            return obj;
          },
          deserialize: (obj: Record<string, string[]>) => {
            const map = observable.map<string, Set<string>>();
            Object.entries(obj || {}).forEach(([key, arr]) => {
              map.set(key, new Set(arr));
            });
            return map;
          }
        }
      ],
      storage: localStorage
    });
  }

  get preferredChannel() {
    const spaceId = this.app.spaces.activeId ?? "@me";

    if (spaceId === "@me")
      return this.getMostRecentChannelForSpace("@me") ?? this.dms[0];

    return (
      this.getMostRecentChannelForSpace(spaceId) ??
      this.getFirstNavigableChannel(spaceId)
    );
  }

  get all() {
    return Array.from(this.channels.values());
  }

  get count() {
    return this.channels.size;
  }

  get dms() {
    const dms = this.all.filter(
      (ch) => ch.type === ChannelType.DM || ch.type === ChannelType.GroupDM
    );

    const callRank = (channelId: string) => {
      if (this.app.calls.isRingingForMe(channelId)) return 3;
      if (this.app.calls.isOutgoing(channelId)) return 2;
      if (this.app.calls.isActive(channelId)) return 1;
      return 0;
    };

    return dms.slice().sort((a, b) => {
      const aCall = callRank(a.id);
      const bCall = callRank(b.id);
      if (aCall !== bCall) return bCall - aCall;

      const aMentions = this.app.readStates.get(a.id)?.mentionCount ?? 0;
      const bMentions = this.app.readStates.get(b.id)?.mentionCount ?? 0;
      if (aMentions > 0 !== bMentions > 0) return bMentions > 0 ? 1 : -1;

      const aUnread = this.app.readStates.get(a.id)?.isUnread ? 1 : 0;
      const bUnread = this.app.readStates.get(b.id)?.isUnread ? 1 : 0;
      if (aUnread !== bUnread) return bUnread - aUnread;

      const aId = a.lastMessageId ?? a.lastMessage?.id;
      const bId = b.lastMessageId ?? b.lastMessage?.id;
      if (aId && bId) {
        try {
          const diff = BigInt(bId) - BigInt(aId);
          return diff > 0n ? 1 : diff < 0n ? -1 : 0;
        } catch {
          return 0;
        }
      }
      if (aId) return -1;
      if (bId) return 1;

      const aTime =
        a.lastMessage?.createdAt?.getTime() ?? a.updatedAt.getTime();
      const bTime =
        b.lastMessage?.createdAt?.getTime() ?? b.updatedAt.getTime();
      return bTime - aTime;
    });
  }

  get unreadDMs() {
    return this.dms.filter((ch) => this.app.readStates.get(ch.id)?.isUnread);
  }

  get railDMs() {
    return this.unreadDMs.filter(
      (channel) =>
        channel.id !== this.activeId &&
        (this.app.readStates.get(channel.id)?.displayMentionCount ?? 0) > 0 &&
        !this.app.relationships.hasBlocked(channel.dmRecipient?.id)
    );
  }

  get hasUnreadDMs() {
    return this.unreadDMs.length > 0;
  }

  getNavigableSpaceChannels(spaceId: Snowflake): Channel[] {
    const space = this.app.spaces.get(spaceId);
    const me = space?.members.me;
    if (!space || !me) return [];

    return space.channels.filter(
      (channel) =>
        channel.isTextChannel &&
        me.canViewChannel(channel) &&
        (channel.id === this.activeId ||
          !this.app.channelFollows.isHidden(spaceId, channel))
    );
  }

  get navigableChannelsForActiveContext(): Channel[] {
    const spaceId = this.active?.spaceId;
    if (!spaceId) return this.dms;

    const space = this.app.spaces.get(spaceId);
    const me = space?.members.me;
    if (!space || !me) return [];

    return space.channels.filter(
      (channel) => channel.isTextChannel && me.canViewChannel(channel)
    );
  }

  getAdjacentUnreadChannel(direction: 1 | -1): Channel | null {
    const candidates = this.navigableChannelsForActiveContext;
    const total = candidates.length;
    if (total === 0) return null;

    const currentIndex = candidates.findIndex(
      (channel) => channel.id === this.activeId
    );
    const startIndex =
      currentIndex !== -1 ? currentIndex : direction === 1 ? -1 : total;

    for (let step = 1; step <= total; step++) {
      const index = (((startIndex + direction * step) % total) + total) % total;
      const candidate = candidates[index];
      if (candidate.id === this.activeId) continue;

      const readState = this.app.readStates.get(candidate.id);
      if (readState?.isUnread && !readState.isMuted) return candidate;
    }

    return null;
  }

  get mentionedChannels() {
    return this.all
      .filter(
        (ch) =>
          ch.type !== ChannelType.DM &&
          ch.type !== ChannelType.GroupDM &&
          (this.app.readStates.get(ch.id)?.mentionCount ?? 0) > 0 &&
          (ch.space?.members.me?.canViewChannel(ch) ?? true)
      )
      .sort((a, b) => {
        const aId = a.lastMessageId;
        const bId = b.lastMessageId;
        if (aId && bId) {
          const diff = BigInt(bId) - BigInt(aId);
          return diff > 0n ? 1 : diff < 0n ? -1 : 0;
        }
        if (aId) return -1;
        if (bId) return 1;
        return 0;
      });
  }

  get active() {
    return this.activeId ? (this.get(this.activeId) ?? null) : null;
  }

  clear() {
    this.activeId = null;
    this.mostRecentBySpace.clear();
    this.channels.clear();
  }

  getDMChannel(userOne: Snowflake, userTwo: Snowflake) {
    return this.all
      .filter((ch) => ch.type === ChannelType.DM)
      .filter(
        (ch) =>
          ch.recipientIds?.includes(userOne) &&
          ch.recipientIds?.includes(userTwo)
      )[0];
  }

  getGroupDMChannel(users: Snowflake[]) {
    return this.all
      .filter((ch) => ch.type === ChannelType.GroupDM)
      .filter((ch) => {
        const recipientIds = ch.recipientIds ?? [];
        return (
          users.every((u) => recipientIds.includes(u)) &&
          recipientIds.length === users.length
        );
      })[0];
  }

  async openDM(recipientId: Snowflake): Promise<Channel> {
    const existing = this.getDMChannel(this.app.account!.id, recipientId);
    if (existing) {
      this.setActive(existing.id);
      return existing;
    }

    const data = await this.app.rest.post<APIChannel>(`/channels/@me`, {
      recipientId
    });

    const hydrated: APIChannel = {
      ...data,
      recipientIds: data.recipientIds,
      recipients: data.recipients
    };

    const channel = this.add(hydrated);
    this.setActive(channel.id);
    this.setMostRecentChannelForSpace("@me", channel.id);
    return channel;
  }

  async openGroupDM({
    recipientIds,
    name,
    iconFile,
    rounded
  }: OpenGroupDMOptions): Promise<Channel> {
    if (recipientIds.length > 9)
      throw new Error(
        "Group DMs cannot exceed 9 recipients (10 including you)"
      );

    const formData = new FormData();

    formData.append("recipientIds", JSON.stringify(recipientIds));

    if (name?.trim()) formData.append("name", name.trim());
    if (iconFile) formData.append("icon", iconFile);
    if (rounded) formData.append("rounded", "true");

    const data = await this.app.rest.postFormData<APIChannel>(
      `/channels/@me/group`,
      formData
    );

    const channel = this.add(data);
    this.setActive(channel.id);
    this.setMostRecentChannelForSpace("@me", channel.id);
    return channel;
  }

  async reopenDM(channelId: Snowflake) {
    const data = await this.app.rest.post<APIChannel>(
      `/channels/@me/${channelId}/open`
    );
    return this.add(data);
  }

  closeDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.unsetActive();

    return this.app.rest.delete(`/channels/@me/${channelId}`);
  }

  leaveGroupDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.unsetActive();

    return this.app.rest.delete(`/channels/@me/group/${channelId}`);
  }

  addGroupDMRecipient(channelId: Snowflake, recipientId: Snowflake) {
    return this.app.rest.put(`/channels/@me/group/${channelId}/recipients`, {
      recipientId
    });
  }

  removeGroupDMRecipient(channelId: Snowflake, userId: Snowflake) {
    return this.app.rest.delete(
      `/channels/@me/group/${channelId}/recipients/${userId}`
    );
  }

  updateGroupDM(channelId: Snowflake, formData: FormData) {
    return this.app.rest.patchFormData<APIChannel>(
      `/channels/${channelId}`,
      formData
    );
  }

  deleteGroupDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.unsetActive();

    return this.app.rest.delete(`/channels/@me/group/${channelId}/delete`);
  }

  setPreferredActive() {
    const preferred = this.preferredChannel;
    if (!preferred?.id) {
      this.logger.warn(
        "No preferred channel found, defaulting to first DM or null"
      );
      this.unsetActive();

      return;
    }

    this.setActive(preferred.id);
  }

  getMostRecentChannelForSpace(spaceId: string): Channel | undefined {
    const id = this.mostRecentBySpace.get(spaceId) ?? undefined;
    return id ? this.get(id) : undefined;
  }

  setMostRecentChannelForSpace(spaceId: string, id?: string | null) {
    if (id == null) this.mostRecentBySpace.delete(spaceId);
    else this.mostRecentBySpace.set(spaceId, id);
  }

  setMostRecentChannel(id?: string | null) {
    this.mostRecentBySpace.set(this.app.spaces.activeId ?? "@me", id ?? null);
  }

  setActive(id: Snowflake) {
    this.activeId = id;
  }

  unsetActive() {
    this.activeId = null;
  }

  add(channel: APIChannel): Channel {
    const exists = this.channels.get(channel.id);
    if (exists) return exists;

    const newChannel = new Channel(this.app, channel);
    this.channels.set(channel.id, newChannel);

    const isDM =
      channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM;

    if (isDM && !this.app.readStates.get(channel.id)) {
      this.app.readStates.addAll([
        {
          id: channel.id,
          lastMessageId: channel.lastMessageId ?? null,
          lastAckedId: channel.lastMessageId ?? null,
          notificationsCursor: null,
          mentionCount: 0,
          badgeCount: 0,
          lastPinTimestamp: null,
          flags: 0n,
          type: ReadStateType.Messages,
          notificationLevel: null,
          mutedUntil: null
        }
      ]);
    }

    return newChannel;
  }

  addAll(channels: APIChannel[]): Channel[] {
    return channels.map((channel) => this.add(channel));
  }

  upsertThread(channel: APIChannel): Channel {
    const existing = this.channels.get(channel.id);
    if (!existing) return this.add(channel);
    existing.update(channel);
    return existing;
  }

  threadsForParent(parentId: Snowflake) {
    return this.all
      .filter((channel) => channel.isThread && channel.parentId === parentId)
      .sort(
        (first, second) =>
          (second.thread?.lastActivityAt.getTime() ?? 0) -
          (first.thread?.lastActivityAt.getTime() ?? 0)
      );
  }

  activeThreadsForParent(parentId: Snowflake) {
    return this.threadsForParent(parentId).filter(
      (channel) => !channel.threadArchived
    );
  }

  joinedActiveThreadsForParent(parentId: Snowflake) {
    return this.activeThreadsForParent(parentId).filter(
      (channel) =>
        channel.threadJoined &&
        (!channel.space?.members.me ||
          channel.space.members.me.canViewChannel(channel))
    );
  }

  threadForStarterMessage(messageId: Snowflake) {
    return (
      this.all.find(
        (channel) =>
          channel.isThread && channel.thread?.starterMessageId === messageId
      ) ?? null
    );
  }

  async fetchThreads(
    parentId: Snowflake,
    archived = false,
    before?: Date | null,
    tagIds: Snowflake[] = []
  ) {
    const query = new URLSearchParams({ archived: String(archived) });
    if (before) query.set("before", before.toISOString());
    if (tagIds.length > 0) query.set("tagIds", tagIds.join(","));
    const result = await this.app.rest.get<APIThreadList>(
      `/channels/${parentId}/threads?${query.toString()}`
    );
    for (const message of result?.firstMessages ?? [])
      this.setForumFirstMessage(message);
    return {
      threads: (result?.threads ?? []).map((thread) =>
        this.upsertThread(thread)
      ),
      hasMore: result?.hasMore ?? false
    };
  }

  forumFirstMessage(threadId: Snowflake) {
    return (
      this.channels.get(threadId)?.messages.get(threadId) ??
      this.forumFirstMessages.get(threadId) ??
      null
    );
  }

  setForumFirstMessage(message: APIMessage) {
    if (message.id !== message.channelId) return;
    const existing = this.forumFirstMessages.get(message.id);
    if (existing) existing.update(message);
    else
      this.forumFirstMessages.set(message.id, new Message(this.app, message));
  }

  pruneForumPostTags(forumId: Snowflake, validTagIds: Snowflake[]) {
    const valid = new Set(validTagIds);
    for (const post of this.threadsForParent(forumId)) {
      if (!post.thread) continue;
      const kept = post.thread.appliedTagIds.filter((tagId) =>
        valid.has(tagId)
      );
      if (kept.length !== post.thread.appliedTagIds.length)
        post.thread.appliedTagIds = kept;
    }
  }

  removeForumFirstMessage(messageId: Snowflake) {
    this.forumFirstMessages.delete(messageId);
  }

  async createForumPost(
    forumId: Snowflake,
    body: {
      name: string;
      content: string;
      appliedTagIds: Snowflake[];
      files: File[];
      spoilers: boolean[];
    }
  ) {
    const form = new FormData();
    form.append("name", body.name);
    if (body.content) form.append("content", body.content);
    form.append("appliedTagIds", JSON.stringify(body.appliedTagIds));
    body.files.forEach((file) => form.append("attachments", file));
    body.spoilers.forEach((spoiler) =>
      form.append("attachmentSpoilers[]", String(spoiler))
    );
    const created = await this.app.rest.postFormData<APIForumPostCreated>(
      `/channels/${forumId}/forum-posts`,
      form
    );
    this.setForumFirstMessage(created.message);
    return this.upsertThread(created.thread);
  }

  async createThread(
    parentId: Snowflake,
    body: {
      name: string;
      private?: boolean;
      messageId?: Snowflake;
      autoArchiveMinutes?: number;
    }
  ) {
    const thread = await this.app.rest.post<APIChannel>(
      `/channels/${parentId}/threads`,
      body
    );
    return this.upsertThread(thread);
  }

  async updateThread(
    threadId: Snowflake,
    body: {
      name?: string;
      archived?: boolean;
      locked?: boolean;
      autoArchiveMinutes?: number;
      invitable?: boolean;
      rateLimitPerUser?: number;
      appliedTagIds?: Snowflake[];
      pinned?: boolean;
    }
  ) {
    const thread = await this.app.rest.patch<APIChannel>(
      `/channels/${threadId}/thread`,
      body
    );
    return this.upsertThread(thread);
  }

  async joinThread(threadId: Snowflake) {
    await this.app.rest.put(`/channels/${threadId}/thread-members/@me`);
    this.get(threadId)?.setThreadJoined(true);
  }

  async leaveThread(threadId: Snowflake) {
    await this.app.rest.delete(`/channels/${threadId}/thread-members/@me`);
    this.get(threadId)?.setThreadJoined(false);
  }

  addThreadMember(threadId: Snowflake, userId: Snowflake) {
    return this.app.rest.put(`/channels/${threadId}/thread-members/${userId}`);
  }

  removeThreadMember(threadId: Snowflake, userId: Snowflake) {
    return this.app.rest.delete(
      `/channels/${threadId}/thread-members/${userId}`
    );
  }

  async fetchThreadMembers(threadId: Snowflake) {
    return (
      (await this.app.rest.get<APIThreadMember[]>(
        `/channels/${threadId}/thread-members`
      )) ?? []
    );
  }

  async deleteThread(threadId: Snowflake) {
    await this.app.rest.delete(`/channels/${threadId}`);
    this.removeThread(threadId);
  }

  removeThread(threadId: Snowflake) {
    if (this.app.openThreadId === threadId) this.app.setOpenThreadId(null);
    this.channels.delete(threadId);
    this.forumFirstMessages.delete(threadId);
  }

  removeThreadsOfParent(parentId: Snowflake) {
    for (const thread of this.threadsForParent(parentId))
      this.removeThread(thread.id);
  }

  update(channel: APIChannel) {
    this.channels.get(channel.id)?.update(channel);
  }

  get(id: Snowflake) {
    return this.channels.get(id);
  }

  remove(id: Snowflake) {
    this.channels.delete(id);
  }

  has(id: Snowflake) {
    return this.channels.has(id);
  }

  sortPosition(channels: Channel[]) {
    return channels.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  }

  toggleCategoryCollapse(spaceId: Snowflake, categoryId: Snowflake) {
    if (!this.collapsedCategories.has(spaceId))
      this.collapsedCategories.set(spaceId, new Set());

    const spaceCollapsed = this.collapsedCategories.get(spaceId)!;
    if (spaceCollapsed.has(categoryId)) spaceCollapsed.delete(categoryId);
    else spaceCollapsed.add(categoryId);
  }

  isCategoryCollapsed(spaceId: Snowflake, categoryId: Snowflake): boolean {
    return this.collapsedCategories.get(spaceId)?.has(categoryId) ?? false;
  }

  getCollapsedCategories(spaceId: Snowflake): Set<Snowflake> {
    return this.collapsedCategories.get(spaceId) ?? new Set<Snowflake>();
  }

  resetCollapsedCategories() {
    this.collapsedCategories.clear();
  }

  getSpaceVisibleChannels(
    spaceId: Snowflake,
    types?: ChannelType[]
  ): Channel[] {
    const space = this.app.spaces.get(spaceId);
    if (!space) return [];

    const me = space.members.me;
    if (!me) return [];

    const all = space.channels;
    const collapsed =
      this.app.channels.collapsedCategories.get(spaceId) ||
      new Set<Snowflake>();

    const follows = this.app.channelFollows;
    const hidesUnfollowed = follows.hidesUnfollowed(spaceId);
    const activeChannel = this.active;
    const previewedChannelId = activeChannel?.isThread
      ? activeChannel.parentId
      : activeChannel?.id;

    const viewableNonCats = all.filter((ch) => {
      if (ch.type === ChannelType.Category) return false;
      if (types && types.length && !types.includes(ch.type)) return false;
      if (
        hidesUnfollowed &&
        ch.id !== previewedChannelId &&
        follows.isHidden(spaceId, ch)
      )
        return false;
      return me.canViewChannel(ch);
    });

    const categoryIdsToShow = new Set(
      viewableNonCats
        .map((c) => c.parentId)
        .filter((id): id is string => Boolean(id))
    );

    const visibleNonCats = viewableNonCats.filter((ch) => {
      const parentId = ch.parentId ?? null;
      return (
        !(parentId && collapsed.has(parentId)) || ch.voiceStates.length > 0
      );
    });

    const visibleCategories = all.filter((ch) => {
      if (ch.type !== ChannelType.Category) return false;

      const hasVisibleChildren = categoryIdsToShow.has(ch.id);
      if (hasVisibleChildren) return true;
      if (hidesUnfollowed && !follows.isFollowed(spaceId, ch)) return false;

      return me.canViewChannel(ch);
    });

    return this.sortPosition([...visibleCategories, ...visibleNonCats]);
  }

  compareChannels = (a: Channel, b: Channel): number =>
    (a.position ?? -1) - (b.position ?? -1);

  getLastPositionInCategory(
    categoryId: Snowflake | null,
    channels: Channel[]
  ): number {
    const inCategory = channels.filter((c) => c.parent?.id === categoryId);
    if (inCategory.length === 0) return -1;
    return Math.max(...inCategory.map((c) => c.position));
  }

  getFirstNavigableChannel(
    spaceId: Snowflake,
    types?: ChannelType[]
  ): Channel | undefined {
    const visibleChannels = this.getSpaceVisibleChannels(spaceId);

    return visibleChannels.find((channel) => {
      if (channel.type === ChannelType.Category) return false;
      if (types && types.length > 0) return types.includes(channel.type);
      return true;
    });
  }

  setChannelOrder(spaceId: Snowflake, newOrder: Channel[]) {
    let currentCategory: Channel | null = null;

    const order = newOrder.map((channel, index) => {
      if (channel.type === ChannelType.Category) {
        currentCategory = channel;
        channel.setParent(null);
        channel.position = index;
      } else {
        channel.setParent(currentCategory);
        channel.position = index;
      }

      this.channels.set(channel.id, channel);

      return channel;
    });

    const payload = order.map((channel) => ({
      id: channel.id,
      parentId: channel.parentId ? channel.parentId : null,
      position: channel.position
    }));

    this.app.rest.patch(`/channels/bulk`, {
      spaceId,
      channels: payload
    });
  }

  async resolve(id: Snowflake, force = false) {
    if (this.has(id) && !force) return this.get(id);
    const channel = await this.app.rest.get<APIChannel>(`/channels/${id}`);
    if (!channel) return undefined;
    return this.add(channel);
  }
}
