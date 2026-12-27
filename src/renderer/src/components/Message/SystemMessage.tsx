import { observer } from "mobx-react-lite";
import {
  MessageBase,
  MessageContent,
  MessageInfo
} from "@components/Message/MessageBase";
import {
  Message as MessageObject,
  type MessageLike
} from "@stores/objects/Message";
import { UserAvatar } from "@components/User/UserAvatar";
import { MessageAuthor } from "@components/Message/MessageAuthor";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Button, IconSlot, Link, Stack, Typography } from "@mutualzz/ui-web";
import { MessageEmbed } from "@components/Message/MessageEmbed";
import {
  AutoModAlert,
  AutoModNotice
} from "@components/Message/AutoModMessage";
import {
  ArrowRightIcon,
  EyeIcon,
  PhoneSlashIcon,
  PushPinIcon
} from "@phosphor-icons/react";
import {
  formatRestError,
  getRetryAfterSeconds,
  isAutoModAlertMessage,
  isAutoModNotice,
  isCallNoticeMessage,
  isChannelPinnedMessage,
  isMemberJoinMessage,
  memberJoinLineIndex,
  Snowflake
} from "@mutualzz/client";
import { hasSystemChannelFlag } from "@mutualzz/bitfield";
import { MessageType } from "@mutualzz/types";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { UserProfilePopoutTrigger } from "@components/Profile/popout/UserProfilePopoutTrigger";
import {
  getSpriteCoordsForEmojiValue,
  getSpriteStyle
} from "@utils/emojis/emojiSprite";
import { useTranslation } from "react-i18next";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import type { MouseEvent } from "react";

interface Props {
  message: MessageLike;
}

const NAME_TOKEN = "\u2063name\u2063";
const WAVE_EMOJI = "👋";
const WAVE_EMOJI_SIZE = 20;

export const SystemMessage = observer(({ message }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { openContextMenu } = useMenu();
  let highlight = false;
  const isEphemeral =
    message instanceof MessageObject && message.flags.has("Ephemeral");
  if (isEphemeral) highlight = true;

  const me = message.space?.members.me;
  const canDeleteNotice =
    message instanceof MessageObject &&
    !isEphemeral &&
    ((isChannelPinnedMessage(message) &&
      message.author?.id === app.account?.id) ||
      !!me?.hasPermission("ManageMessages", message.channel));

  const handleContextMenu = (event: MouseEvent) => {
    if (!canDeleteNotice || !(message instanceof MessageObject)) return;

    openContextMenu(event, {
      type: "message",
      message
    });
  };

  if (isAutoModAlertMessage(message))
    return <AutoModAlert message={message} onContextMenu={handleContextMenu} />;

  if (isAutoModNotice(message)) return <AutoModNotice message={message} />;

  if (isCallNoticeMessage(message)) {
    return (
      <MessageBase header system onContextMenu={handleContextMenu}>
        <MessageInfo>
          <IconSlot size={20}>
            <PhoneSlashIcon weight="fill" />
          </IconSlot>
        </MessageInfo>
        <MessageContent>
          <Typography level="body-sm" textColor="secondary">
            {message.content}
          </Typography>
        </MessageContent>
      </MessageBase>
    );
  }

  if (isChannelPinnedMessage(message)) {
    const name =
      message.member?.displayName ??
      message.author?.displayName ??
      message.author?.username ??
      t("unknown");

    return (
      <MessageBase header system onContextMenu={handleContextMenu}>
        <MessageInfo>
          <IconSlot size={20}>
            <PushPinIcon weight="fill" />
          </IconSlot>
        </MessageInfo>
        <MessageContent>
          <Typography level="body-sm" textColor="secondary">
            {t("system.pinnedMessage", { name })}
          </Typography>
        </MessageContent>
      </MessageBase>
    );
  }

  if (isMemberJoinMessage(message)) {
    const author = message.author;
    const space = message.space;
    const channel = message.channel;
    const name =
      message.member?.displayName ??
      author?.displayName ??
      author?.username ??
      t("unknown");
    const [beforeName, afterName = ""] = t(
      `system.memberJoin.lines.${memberJoinLineIndex(message.id)}`,
      { name: NAME_TOKEN }
    ).split(NAME_TOKEN);

    const canWave =
      message instanceof MessageObject &&
      !!author &&
      author.id !== app.account?.id &&
      !!space &&
      !hasSystemChannelFlag(
        space.systemChannelFlags,
        "SuppressJoinNotificationReplies"
      ) &&
      !!me?.canSendMessages(channel);

    const waveCoords = getSpriteCoordsForEmojiValue(WAVE_EMOJI);

    const wave = async () => {
      if (!(message instanceof MessageObject) || !channel || !app.account)
        return;

      const nonce = Snowflake.generate();
      const account = app.account.raw;
      const queued = app.queue.add({
        id: nonce,
        content: WAVE_EMOJI,
        author: account,
        authorId: account.id,
        channelId: channel.id,
        spaceId: channel.spaceId ?? null,
        createdAt: new Date().toISOString(),
        type: MessageType.Reply,
        repliedToId: message.id,
        repliedTo: message
      });

      if (channel.messages.historyWindow) channel.messages.jumpToPresent();

      try {
        await channel.sendMessage(
          {
            content: WAVE_EMOJI,
            nonce,
            repliedToId: message.id,
            mentionReply: true
          },
          queued
        );
      } catch (error) {
        const retryAfterSeconds = getRetryAfterSeconds(error);
        if (retryAfterSeconds) channel.startSlowmode(retryAfterSeconds);
        queued.fail(formatRestError(error, t("unknownError")));
      }
    };

    return (
      <MessageBase header system onContextMenu={handleContextMenu}>
        <MessageInfo>
          <IconSlot size={20} color="success">
            <ArrowRightIcon weight="bold" />
          </IconSlot>
        </MessageInfo>
        <MessageContent>
          <Typography level="body-sm" textColor="secondary">
            {beforeName}
            {author ? (
              <UserProfilePopoutTrigger placement="right" user={author}>
                <Typography
                  level="body-sm"
                  fontWeight="bold"
                  textColor="primary"
                  css={{
                    cursor: "pointer",
                    ":hover": { textDecoration: "underline" }
                  }}
                >
                  <UserDisplayName
                    userId={author.id}
                    nameStyle={resolveNameStyle(message.member, author)}
                  >
                    {name}
                  </UserDisplayName>
                </Typography>
              </UserProfilePopoutTrigger>
            ) : (
              name
            )}
            {afterName}
          </Typography>
          {canWave && (
            <Stack direction="row" pt={0.75}>
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                startDecorator={
                  waveCoords ? (
                    <span
                      style={getSpriteStyle(
                        waveCoords.sheetX,
                        waveCoords.sheetY,
                        WAVE_EMOJI_SIZE
                      )}
                      aria-hidden
                    />
                  ) : (
                    WAVE_EMOJI
                  )
                }
                onClick={() => void wave()}
              >
                {t("system.memberJoin.wave", { name })}
              </Button>
            </Stack>
          )}
        </MessageContent>
      </MessageBase>
    );
  }

  return (
    <MessageBase
      header
      system
      highlight={highlight}
      onContextMenu={handleContextMenu}
    >
      <MessageInfo>
        <UserAvatar user={message.author} member={message.member} size="lg" />
      </MessageInfo>
      <MessageContent>
        <MessageAuthor message={message} />
        {message.content && (
          <MarkdownRenderer
            value={message.content}
            spaceId={message.channel?.spaceId ?? null}
          />
        )}
        {"embeds" in message && message.embeds.length > 0 && (
          <Stack pb={0.25}>
            {message.embeds.map((embed, index) => (
              <MessageEmbed key={index} embed={embed} />
            ))}
          </Stack>
        )}
        {isEphemeral && (
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <IconSlot size={14}>
              <EyeIcon />
            </IconSlot>
            <Typography level="label-xs" textColor="secondary">
              {t("system.ephemeralOnlyYou")}
            </Typography>
            <Link textColor="accent" onClick={() => message.dismiss()}>
              {t("system.dismissMessage")}
            </Link>
          </Stack>
        )}
      </MessageContent>
    </MessageBase>
  );
});
