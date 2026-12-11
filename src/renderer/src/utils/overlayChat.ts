import {
  getMarkdown,
  markdownToPlainText
} from "@components/Markdown/MarkdownRenderer/markdownParser";
import { parseTimestamp } from "@mutualzz/client";
import i18n from "@renderer/i18n";
import type {
  OverlayChatLookups,
  OverlayChatMessage,
  OverlayChatSnapshot
} from "@renderer/overlay/types";
import type { AppStore } from "@renderer/stores/App.store";
import type { Channel } from "@renderer/stores/objects/Channel";
import { resolveOverlayAvatarUrl } from "@utils/overlay";

const MAX_CHAT_MESSAGES = 30;

const USER_MENTION_PATTERN = /data-type="user" data-id="(\d+)"/g;
const ROLE_MENTION_PATTERN = /data-type="role" data-id="(\d+)"/g;
const CHANNEL_LINK_PATTERN = /<channellink[^>]*data-id="(\d+)"/g;
const TIMESTAMP_PATTERN = /<timestamp[^>]*data-raw="([^"]+)"/g;

export interface OverlayChatSourceMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string | null;
  avatarUrl: string | null;
  createdAt: number;
  content: string;
  hasAttachments: boolean;
}

export interface OverlayChatSource {
  channelId: string | null;
  channelName: string | null;
  canSend: boolean;
  messages: OverlayChatSourceMessage[];
}

export const EMPTY_OVERLAY_CHAT_SOURCE: OverlayChatSource = {
  channelId: null,
  channelName: null,
  canSend: false,
  messages: []
};

export function resolveOverlayChatChannel(app: AppStore): Channel | null {
  const pinnedId = app.overlay.chatChannelId;
  const pinned = pinnedId ? app.channels.get(pinnedId) : null;
  if (pinned) return pinned;

  const voiceChannel = app.voice.channel;
  if (voiceChannel?.isVoiceChannel || voiceChannel?.isTextChannel)
    return voiceChannel;
  return null;
}

function overlayChannelName(channel: Channel) {
  if (channel.space) return markdownToPlainText(channel.name ?? "") || null;
  return channel.searchableName;
}

function canSendInChannel(channel: Channel) {
  if (channel.isDM)
    return !channel.dmRecipients.some((recipient) =>
      recipient.flags.has("System")
    );
  if (channel.isGroupDM) return true;
  return !!channel.space?.members.me?.canSendMessages(channel);
}

export function buildOverlayChatSource(app: AppStore): OverlayChatSource {
  if (!app.overlay.enabled) return EMPTY_OVERLAY_CHAT_SOURCE;
  const channel = resolveOverlayChatChannel(app);
  if (!channel) return EMPTY_OVERLAY_CHAT_SOURCE;

  const messages = channel.messages.visible
    .slice(-MAX_CHAT_MESSAGES)
    .map((message) => {
      const member = channel.space?.members.get(message.authorId);
      const author = app.users.get(message.authorId);
      return {
        id: message.id,
        authorId: message.authorId,
        authorName: member?.displayName ?? author?.displayName ?? "",
        authorColor: member?.highestRole?.color ?? null,
        avatarUrl: resolveOverlayAvatarUrl(member, author),
        createdAt: message.createdAt.getTime(),
        content: message.content ?? "",
        hasAttachments:
          "attachments" in message && message.attachments.length > 0
      };
    });

  return {
    channelId: channel.id,
    channelName: overlayChannelName(channel),
    canSend: canSendInChannel(channel),
    messages
  };
}

function collectIds(html: string, patterns: RegExp[], into: Set<string>) {
  for (const pattern of patterns)
    for (const match of html.matchAll(pattern)) into.add(match[1]);
}

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function decodeAttribute(value: string) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

export async function renderOverlayChatSnapshot(
  app: AppStore,
  source: OverlayChatSource
): Promise<OverlayChatSnapshot> {
  const markdown = getMarkdown("chat");
  const locale = i18n.language;
  const userIds = new Set<string>();
  const roleIds = new Set<string>();
  const channelIds = new Set<string>();
  const timestampRaws = new Set<string>();

  const messages: OverlayChatMessage[] = await Promise.all(
    source.messages.map(async (message) => {
      const html = message.content
        ? await markdown.renderAsync(message.content)
        : `<p>${escapeHtml(i18n.t("chat:overlay.attachment"))}</p>`;

      collectIds(html, [USER_MENTION_PATTERN], userIds);
      collectIds(html, [ROLE_MENTION_PATTERN], roleIds);
      collectIds(html, [CHANNEL_LINK_PATTERN], channelIds);
      for (const match of html.matchAll(TIMESTAMP_PATTERN))
        timestampRaws.add(decodeAttribute(match[1]));

      return {
        id: message.id,
        authorId: message.authorId,
        authorName: message.authorName || i18n.t("chat:unknownUser"),
        authorColor: message.authorColor,
        avatarUrl: message.avatarUrl,
        time: new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(
          message.createdAt
        ),
        createdAt: message.createdAt,
        html:
          message.hasAttachments && !message.content
            ? html
            : message.hasAttachments
              ? `${html}<p>${escapeHtml(i18n.t("chat:overlay.attachment"))}</p>`
              : html
      };
    })
  );

  const channel = source.channelId ? app.channels.get(source.channelId) : null;
  const space = channel?.space;

  const lookups: OverlayChatLookups = {
    users: {},
    roles: {},
    channels: {},
    timestamps: {},
    unknownUser: i18n.t("chat:unknownUser"),
    unknownRole: i18n.t("chat:mentions.unknownRole")
  };

  for (const userId of userIds) {
    const user = app.users.get(userId);
    if (!user) continue;
    const member = space?.members.get(userId);
    lookups.users[userId] = {
      name: member?.displayName ?? user.displayName,
      color: member?.highestRole?.color ?? null,
      avatarUrl: resolveOverlayAvatarUrl(member, user)
    };
  }

  for (const roleId of roleIds) {
    const role = space?.roles.get(roleId);
    if (role) lookups.roles[roleId] = { name: role.name, color: role.color };
  }

  for (const channelId of channelIds) {
    const linked = app.channels.get(channelId);
    const name = linked ? overlayChannelName(linked) : null;
    if (name) lookups.channels[channelId] = name;
  }

  for (const raw of timestampRaws) {
    const timestamp = parseTimestamp(raw);
    if (!timestamp) continue;
    lookups.timestamps[raw] = {
      seconds: timestamp.seconds,
      style: timestamp.style
    };
  }

  return {
    channelId: source.channelId,
    channelName: source.channelName,
    placeholder: source.channelName
      ? i18n.t("chat:overlay.messagePlaceholder", {
          channel: source.channelName
        })
      : "",
    canSend: source.canSend,
    locale,
    messages,
    lookups
  };
}
