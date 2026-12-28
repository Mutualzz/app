import type { APIMessage, Snowflake } from "@mutualzz/types";
import { MessageType } from "@mutualzz/types";
import {
  type IObservableArray,
  makeAutoObservable,
  observable,
  runInAction
} from "mobx";
import type { AppStore } from "./App.store";
import { Message, type MessageLike } from "./objects/Message";

const PAGE_SIZE = 50;
const INITIAL_RETRY_DELAYS_MS = [1000, 2000, 4000];
const PAGE_RETRY_DELAY_MS = 5000;
const GROUP_GAP_MS = 10 * 60 * 1000;

export interface MessageRow {
  key: string;
  message: MessageLike;
  isGroupStart: boolean;
  showDateSeparator: boolean;
  blockedCount: number;
  isBlockedExpanded: boolean;
}

interface HistoryWindow {
  startId: Snowflake;
  endId: Snowflake;
  hasOlder: boolean;
}

const isBefore = (first: Snowflake, second: Snowflake) =>
  BigInt(first) < BigInt(second);

const sortByDate = (messages: MessageLike[]) =>
  [...messages].sort(
    (first, second) => first.createdAt.getTime() - second.createdAt.getTime()
  );

const isEphemeral = (message: MessageLike) =>
  message instanceof Message && message.isEphemeral;

const continuesGroup = (previous: MessageLike, message: MessageLike) =>
  !(message instanceof Message && message.interaction) &&
  isEphemeral(previous) === isEphemeral(message) &&
  previous.authorId === message.authorId &&
  previous.type === message.type &&
  message.type === MessageType.Default &&
  message.createdAt.getTime() - previous.createdAt.getTime() <= GROUP_GAP_MS;

const isSameDay = (first: MessageLike, second: MessageLike) =>
  first.createdAt.toDateString() === second.createdAt.toDateString();

const getRowKey = (message: MessageLike) =>
  message instanceof Message && message.isMine && message.nonce
    ? String(message.nonce)
    : String(message.id);

export class MessageStore {
  isLoadingOlder = false;
  isLoadingNewer = false;
  hasLoaded = false;
  isShortPage = false;
  historyWindow: HistoryWindow | null = null;
  viewVersion = 0;
  generation = 0;
  expandedBlockedIds = observable.set<Snowflake>();

  private readonly app: AppStore;
  private readonly channelId: Snowflake;

  private readonly messages: IObservableArray<Message>;
  private liveStartId: Snowflake | null = null;
  private hasOlderLive = true;
  private initialLoad: Promise<void> | null = null;

  constructor(app: AppStore, channelId: Snowflake) {
    this.app = app;
    this.channelId = channelId;

    this.messages = observable.array([]);

    makeAutoObservable(this, {}, { autoBind: true });
  }

  get count() {
    return this.messages.length;
  }

  get all() {
    return this.messages;
  }

  get hasOlder() {
    return this.historyWindow?.hasOlder ?? this.hasOlderLive;
  }

  get visible(): MessageLike[] {
    const { historyWindow, liveStartId } = this;

    if (historyWindow)
      return sortByDate(
        this.messages.filter(
          (message) =>
            !isBefore(message.id, historyWindow.startId) &&
            !isBefore(historyWindow.endId, message.id)
        )
      );

    const live = this.messages.filter(
      (message) => !liveStartId || !isBefore(message.id, liveStartId)
    );
    return [...sortByDate(live), ...this.app.queue.get(this.channelId)];
  }

  get rows(): MessageRow[] {
    const messages = this.visible;
    const rows: MessageRow[] = [];

    const pushMessage = (index: number, isBelowNotice = false) => {
      const message = messages[index];
      const previous = messages[index - 1];
      const isNewDay = !previous || !isSameDay(previous, message);

      rows.push({
        key: getRowKey(message),
        message,
        showDateSeparator: isNewDay && !isBelowNotice,
        isGroupStart:
          isNewDay || isBelowNotice || !continuesGroup(previous, message),
        blockedCount: 0,
        isBlockedExpanded: false
      });
    };

    let index = 0;
    while (index < messages.length) {
      const blockedRun = this.getBlockedRun(messages, index);
      if (blockedRun.length === 0) {
        pushMessage(index);
        index += 1;
        continue;
      }

      const [firstMessage] = blockedRun;
      const previous = messages[index - 1];
      const isBlockedExpanded = blockedRun.some((message) =>
        this.expandedBlockedIds.has(message.id)
      );

      rows.push({
        key: `blocked-${firstMessage.id}`,
        message: firstMessage,
        showDateSeparator: !previous || !isSameDay(previous, firstMessage),
        isGroupStart: true,
        blockedCount: blockedRun.length,
        isBlockedExpanded
      });

      if (isBlockedExpanded)
        blockedRun.forEach((_message, offset) =>
          pushMessage(index + offset, offset === 0)
        );

      index += blockedRun.length;
    }

    return rows;
  }

  getBlockedRun(messages: MessageLike[], startIndex: number) {
    const run: MessageLike[] = [];

    for (let index = startIndex; index < messages.length; index++) {
      const message = messages[index];
      const isHidden =
        (message.type === MessageType.Default ||
          message.type === MessageType.Reply) &&
        this.app.relationships.hasBlocked(message.authorId);

      if (!isHidden || (run.length > 0 && !isSameDay(run[0], message))) break;
      run.push(message);
    }

    return run;
  }

  toggleBlocked(firstId: Snowflake) {
    const messages = this.visible;
    const startIndex = messages.findIndex((message) => message.id === firstId);
    if (startIndex === -1) return;

    const run = this.getBlockedRun(messages, startIndex);
    const isExpanded = run.some((message) =>
      this.expandedBlockedIds.has(message.id)
    );

    if (isExpanded)
      run.forEach((message) => this.expandedBlockedIds.delete(message.id));
    else this.expandedBlockedIds.add(firstId);
  }

  async fetchPage(query: Record<string, Snowflake>) {
    const page = await this.app.rest.get<APIMessage[]>(
      `/channels/${this.channelId}/messages`,
      { limit: PAGE_SIZE, includeBlocked: true, ...query }
    );
    return [...page].sort((first, second) =>
      isBefore(first.id, second.id) ? -1 : 1
    );
  }

  async fetchInitialPage() {
    for (const delay of INITIAL_RETRY_DELAYS_MS) {
      try {
        return await this.fetchPage({});
      } catch {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    return this.fetchPage({});
  }

  async fetchNextPage(query: Record<string, Snowflake>) {
    try {
      return await this.fetchPage(query);
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, PAGE_RETRY_DELAY_MS));
      throw error;
    }
  }

  async runInitialLoad() {
    const generation = this.generation;

    try {
      const page = await this.fetchInitialPage();
      if (generation !== this.generation) return;

      runInAction(() => {
        this.addAll(page);
        this.liveStartId = page[0]?.id ?? null;
        this.hasOlderLive = page.length > 0;
        this.isShortPage = page.length < PAGE_SIZE;
        this.hasLoaded = true;
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.initialLoad = null;
        });
    }
  }

  async loadInitial() {
    if (this.hasLoaded) return;

    this.initialLoad ??= this.runInitialLoad();
    await this.initialLoad;
  }

  async loadOlder() {
    const startId = this.historyWindow?.startId ?? this.liveStartId;
    if (!startId || !this.hasOlder || this.isLoadingOlder) return;

    const { generation } = this;
    this.isLoadingOlder = true;

    try {
      const page = await this.fetchNextPage({ before: startId });
      const currentStartId = this.historyWindow?.startId ?? this.liveStartId;
      if (generation !== this.generation || startId !== currentStartId) return;

      runInAction(() => {
        this.addAll(page);
        this.isShortPage = page.length < PAGE_SIZE;
        const oldestId = page[0]?.id;

        if (this.historyWindow) {
          if (oldestId) this.historyWindow.startId = oldestId;
          else this.historyWindow.hasOlder = false;
        } else if (oldestId) this.liveStartId = oldestId;
        else this.hasOlderLive = false;
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.isLoadingOlder = false;
        });
    }
  }

  async loadNewer() {
    const endId = this.historyWindow?.endId;
    if (!endId || !this.hasLoaded || this.isLoadingNewer) return;

    const { generation } = this;
    this.isLoadingNewer = true;

    try {
      const page = await this.fetchNextPage({ after: endId });
      if (generation !== this.generation) return;

      runInAction(() => {
        if (this.historyWindow?.endId !== endId) return;
        this.addAll(page);

        const newestId = page[page.length - 1]?.id;
        const reachedLive =
          !newestId ||
          newestId === endId ||
          !this.liveStartId ||
          !isBefore(newestId, this.liveStartId);

        if (reachedLive) this.joinLive(this.historyWindow.startId);
        else this.historyWindow.endId = newestId;
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.isLoadingNewer = false;
        });
    }
  }

  async jumpTo(id: Snowflake) {
    this.expandedBlockedIds.add(id);

    if (this.visible.some((message) => message.id === id)) return true;

    await this.loadInitial();
    if (this.visible.some((message) => message.id === id)) return true;

    if (this.has(id) && this.liveStartId && !isBefore(id, this.liveStartId)) {
      this.jumpToPresent();
      return true;
    }

    const generation = this.generation;
    const page = await this.fetchPage({ around: id });
    if (generation !== this.generation) return false;
    if (!page.some((message) => message.id === id)) return false;

    runInAction(() => {
      const startId = page[0].id;
      const endId = page[page.length - 1].id;

      this.addAll(page);
      this.isShortPage = false;
      this.historyWindow = { startId, endId, hasOlder: true };
      this.viewVersion += 1;

      if (this.liveStartId && !isBefore(endId, this.liveStartId))
        this.joinLive(startId);
    });
    return true;
  }

  jumpToPresent() {
    this.historyWindow = null;
    this.viewVersion += 1;
  }

  joinLive(startId: Snowflake) {
    if (!this.liveStartId || isBefore(startId, this.liveStartId)) {
      this.liveStartId = startId;
      this.hasOlderLive = this.historyWindow?.hasOlder ?? true;
    }
    this.historyWindow = null;
  }

  clear() {
    this.generation += 1;
    this.messages.clear();
    this.liveStartId = null;
    this.hasOlderLive = true;
    this.historyWindow = null;
    this.hasLoaded = false;
    this.isShortPage = false;
    this.initialLoad = null;
    this.expandedBlockedIds.clear();
    this.isLoadingOlder = false;
    this.isLoadingNewer = false;
  }

  add(message: APIMessage) {
    const existing = this.get(message.id);
    if (existing) return existing;

    const newMessage = new Message(this.app, message);
    this.messages.push(newMessage);
    return newMessage;
  }

  addAll(messages: APIMessage[]) {
    return messages.map((message) => this.add(message));
  }

  get(id: Snowflake) {
    return this.messages.find((message) => message.id === id);
  }

  has(id: Snowflake) {
    return this.messages.some((message) => message.id === id);
  }

  remove(id: Snowflake) {
    const message = this.get(id);
    if (!message) return;
    this.messages.remove(message);
  }

  removeBulk(ids: Snowflake[]) {
    ids.forEach((id) => this.remove(id));
  }

  prune(keepCount: number) {
    this.historyWindow = null;
    this.expandedBlockedIds.clear();

    const { liveStartId } = this;
    const live = this.messages
      .filter((message) => !liveStartId || !isBefore(message.id, liveStartId))
      .sort((first, second) => (isBefore(first.id, second.id) ? -1 : 1));
    const kept = live.slice(-keepCount);

    if (kept.length < live.length && this.hasLoaded) {
      this.liveStartId = kept[0].id;
      this.hasOlderLive = true;
      this.isShortPage = false;
    }

    if (kept.length < this.messages.length) this.messages.replace(kept);
  }

  update(message: APIMessage) {
    const oldMessage = this.get(message.id);
    if (!oldMessage) return;

    oldMessage.update(message);
  }

  async resolve(channelId: Snowflake, id: Snowflake, force = false) {
    if (this.has(id) && !force) return this.get(id);
    const message = await this.app.rest.get<APIMessage>(
      `/channels/${channelId}/messages/${id}`
    );
    if (!message) return undefined;
    return this.add(message);
  }
}
