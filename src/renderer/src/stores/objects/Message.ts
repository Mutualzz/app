import type {
  APIAttachment,
  APICodedLink,
  APIComponentRow,
  APIMessage,
  APIMessageThreadSummary,
  APIMessageEmbed,
  APIMessageInteraction,
  APIMessageMention,
  APIMessageReaction,
  APIMessageReactionEmoji,
  APIMessageReactionEvent,
  APIMessageReactionRemoveAllEvent,
  APIMessageReactionRemoveEmojiEvent,
  APIMessageReactionRemoveEvent,
  APIUser,
  Snowflake
} from "@mutualzz/types";
import { getInstallingUserId, MessageType } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import { action, makeObservable, observable } from "mobx";
import { MessageBase } from "./MessageBase";
import type { QueuedMessage, QueuedMessageData } from "./QueuedMessage";
import { BitField, messageFlags, type MessageFlags } from "@mutualzz/bitfield";
import { type Expression } from "@stores/objects/Expression";
import {
  applyReactionAdd,
  applyReactionRemove,
  applyReactionRemoveEmoji,
  reactionEmojiToBody,
  reactionEmojisMatch
} from "@mutualzz/client";

export type MessageLike = Message | QueuedMessage;
export type MessageLikeData = APIMessage | QueuedMessageData;

export type CommandState =
  | { status: "sending" }
  | { status: "thinking" }
  | { status: "failed"; error?: string };

export class Message extends MessageBase {
  declare channelId: Snowflake;
  updatedAt?: Date | null;

  nonce?: Snowflake | null;
  declare spaceId?: Snowflake | null;
  embeds: APIMessageEmbed[];
  codedLinks: APICodedLink[];
  attachments: APIAttachment[];
  components: APIComponentRow[];
  flags: BitField<MessageFlags>;
  mentions: APIMessageMention[];
  expressions = observable.array<Expression>();
  reactions: APIMessageReaction[] = [];

  edited: boolean;
  pinned: boolean;
  threadSummary: APIMessageThreadSummary | null;
  interaction: APIMessageInteraction | null;
  installingUserId: string | null;
  commandState: CommandState | null = null;

  // We store this value to allow users edit their messages
  editing = false;

  constructor(app: AppStore, data: APIMessage) {
    super(app, data);

    this.id = data.id;

    if (data.channel) this._channel = this.app.channels.add(data.channel);

    this.content = data.content;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : null;
    this.nonce = data.nonce;
    this.edited = data.edited ?? false;
    this.pinned = data.pinned ?? false;
    this.threadSummary = data.thread ?? null;
    this.interaction = data.interaction ?? null;
    this.installingUserId =
      getInstallingUserId(data.authorizingIntegrationOwners) ?? null;

    this.mentions = data.mentions ?? [];

    this.embeds = data.embeds ?? [];
    this.codedLinks = data.codedLinks ?? [];
    this.attachments = data.attachments ?? [];
    this.components = data.components ?? [];
    this.expressions = observable.array<Expression>(
      this.app.expressions.addAll(data.expressions ?? [])
    );
    this.reactions = data.reactions ?? [];
    this.flags = BitField.fromString(messageFlags, data.flags.toString());

    this.repliedToId = data.repliedToId ?? null;
    if (data.repliedTo)
      this._repliedTo =
        this.channel?.messages.get(data.repliedTo.id) ??
        new Message(this.app, data.repliedTo);

    this.spaceId = data.spaceId;
    if (data.space) this._space = this.app.spaces.add(data.space);

    makeObservable(this, {
      updatedAt: observable,
      nonce: observable,
      embeds: observable.shallow,
      codedLinks: observable.shallow,
      attachments: observable.shallow,
      components: observable.ref,
      expressions: observable,
      reactions: observable.shallow,
      edited: observable,
      pinned: observable,
      threadSummary: observable.ref,
      commandState: observable.ref,
      editing: observable,
      update: action.bound,
      setEditing: action.bound,
      setReactions: action.bound,
      handleReactionAdd: action.bound,
      handleReactionRemove: action.bound,
      handleReactionRemoveEmoji: action.bound,
      handleReactionRemoveAll: action.bound,
      toggleReaction: action.bound,
      setPinned: action.bound,
      setCommandState: action.bound
    });
  }

  update(message: APIMessage) {
    this.id = message.id;
    this.channelId = message.channelId;

    if (message.channel) {
      this._channel = this.app.channels.add(message.channel);
    }

    this.spaceId = message.spaceId ?? null;
    if (message.space) this._space = this.app.spaces.add(message.space);

    this.content = message.content;
    this.nonce = message.nonce ?? null;
    this.embeds = message.embeds ?? this.embeds ?? [];
    this.codedLinks = message.codedLinks ?? this.codedLinks ?? [];
    this.attachments = message.attachments ?? this.attachments ?? [];
    this.components = message.components ?? this.components;
    this.expressions = observable.array<Expression>(
      this.app.expressions.addAll(
        message.expressions ?? this.expressions.map((exp) => exp.toJSON()) ?? []
      )
    );
    this.reactions = message.reactions ?? this.reactions;

    this.createdAt = new Date(message.createdAt);
    this.updatedAt = message.updatedAt ? new Date(message.updatedAt) : null;

    this.edited = message.edited ?? this.edited;
    this.pinned = message.pinned ?? this.pinned;
    this.threadSummary = message.thread ?? this.threadSummary;
    this.type = message.type ?? this.type;
  }

  setEditing(value: boolean) {
    if (value) {
      const channel = this.app.channels.get(this.channelId);
      channel?.messages.all.forEach((m) => {
        if (m.id !== this.id && m.editing) m.setEditing(false);
      });
    }
    this.editing = value;
  }

  get isEphemeral() {
    return this.flags.has("Ephemeral");
  }

  setCommandState(commandState: CommandState) {
    this.commandState = commandState;
  }

  get isMine() {
    return this.authorId === this.app.account?.id;
  }

  get isFromMyApp() {
    return (
      !this.isEphemeral &&
      !!this.installingUserId &&
      this.installingUserId === this.app.account?.id
    );
  }

  get canDelete() {
    return (
      (this.isMine &&
        this.type !== MessageType.MemberJoin &&
        this.type !== MessageType.AutoModAlert) ||
      this.isFromMyApp ||
      !!this.space?.members.me?.hasPermission("ManageMessages", this.channel)
    );
  }

  get canReact() {
    return (
      !this.isEphemeral &&
      (!this.space ||
        !!this.space.members.me?.hasPermission("AddReactions", this.channel))
    );
  }

  get canPin() {
    return (
      !this.space ||
      !!this.space.members.me?.hasPermission("PinMessages", this.channel)
    );
  }

  setPinned(pinned: boolean) {
    this.pinned = pinned;
  }

  async togglePinned() {
    const route = `channels/${this.channelId}/messages/${this.id}/pin`;
    const nextPinned = !this.pinned;

    if (nextPinned) await this.app.rest.put(route, {});
    else await this.app.rest.delete(route);

    this.setPinned(nextPinned);
    void this.app.queryClient.invalidateQueries({
      queryKey: ["channel-pins", this.channelId]
    });
  }

  setReactions(reactions: APIMessageReaction[]) {
    this.reactions = reactions;
  }

  handleReactionAdd(payload: APIMessageReactionEvent) {
    this.setReactions(
      applyReactionAdd(this.reactions, payload, this.app.account?.id)
    );
  }

  handleReactionRemove(payload: APIMessageReactionRemoveEvent) {
    this.setReactions(
      applyReactionRemove(this.reactions, payload, this.app.account?.id)
    );
  }

  handleReactionRemoveEmoji(payload: APIMessageReactionRemoveEmojiEvent) {
    this.setReactions(applyReactionRemoveEmoji(this.reactions, payload));
  }

  handleReactionRemoveAll(_payload: APIMessageReactionRemoveAllEvent) {
    this.setReactions([]);
  }

  async toggleReaction(emoji: APIMessageReactionEmoji) {
    const path = `/channels/${this.channelId}/messages/${this.id}/reactions/@me`;
    const body = reactionEmojiToBody(emoji);
    const existing = this.reactions.find((reaction) =>
      reactionEmojisMatch(reaction.emoji, emoji)
    );
    const previous = this.reactions;

    if (existing?.me) {
      this.handleReactionRemove({
        channelId: this.channelId,
        messageId: this.id,
        userId: this.app.account!.id,
        emoji
      });

      try {
        await this.app.rest.delete(path, {}, body);
      } catch {
        this.setReactions(previous);
        throw new Error("Failed to remove reaction");
      }

      return;
    }

    this.handleReactionAdd({
      channelId: this.channelId,
      messageId: this.id,
      userId: this.app.account!.id,
      emoji
    });

    try {
      await this.app.rest.put(path, body);
    } catch {
      this.setReactions(previous);
      throw new Error("Failed to add reaction");
    }
  }

  fetchReactionUsers(emoji: APIMessageReactionEmoji, limit: number) {
    const emojiQuery =
      emoji.type === "unicode"
        ? { type: "unicode", value: emoji.value }
        : { type: "expression", id: emoji.expression.id };

    return this.app.rest.get<APIUser[]>(
      `/channels/${this.channelId}/messages/${this.id}/reactions`,
      { ...emojiQuery, limit }
    );
  }

  async edit(content: string) {
    const updated = await this.app.rest.patch<APIMessage, { content: string }>(
      `/channels/${this.channelId}/messages/${this.id}`,
      { content }
    );

    if (!content.trim()) {
      this.channel?.messages.remove(this.id);
      this.setEditing(false);
      return updated;
    }

    this.update(updated);
    this.setEditing(false);
    return updated;
  }

  async delete() {
    return this.app.rest.delete(
      `/channels/${this.channelId}/messages/${this.id}`
    );
  }

  dismiss() {
    this.channel?.messages.remove(this.id);
  }
}
