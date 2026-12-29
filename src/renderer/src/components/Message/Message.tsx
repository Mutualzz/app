import { missingAuthorKey } from "@utils/missingAuthor";
import { RoleIcon } from "@components/Role/RoleIcon";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { useMenu } from "@contexts/ContextMenu.context";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  Message as MessageObject,
  Message as MessageInstance,
  type MessageLike
} from "@stores/objects/Message";
import {
  QueuedMessage,
  QueuedMessageStatus
} from "@stores/objects/QueuedMessage";
import { observer } from "mobx-react-lite";
import {
  isMemberJoinMessage,
  isSystemMessageType,
  isSystemUser,
  memberJoinLineIndex
} from "@mutualzz/client";
import { MessageAuthor } from "./MessageAuthor";
import {
  MessageBase,
  MessageContent,
  MessageContentText,
  MessageDetails,
  MessageInfo,
  MessageRow,
  ReplyAuthorName,
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplyContentText,
  ReplySection
} from "./MessageBase";
import { MessageEmbed } from "./MessageEmbed";
import { MessageComponents } from "@components/MessageComponents/MessageComponents";
import { EphemeralFooter } from "./EphemeralFooter";
import { CommandStateText } from "@components/Commands/CommandStateText";
import { CommandUsedLine } from "@components/Commands/CommandUsedLine";
import { CodedLinkPreview } from "@components/Space/CodedLinkPreview";
import { MessageToolbar } from "./MessageToolbar";
import { MessageInput } from "./MessageInput";
import { MessageSticker } from "./MessageSticker";
import { MessageReactions } from "./MessageReactions";
import { ThreadChip } from "@components/Thread/ThreadChip";
import dayjs from "dayjs";
import { Tooltip } from "@components/Tooltip";
import { ExpressionType, MessageType } from "@mutualzz/types";
import { MessageAttachment } from "./MessageAttachment";
import { NsfwMediaBlur } from "./NsfwMediaBlur";
import { FileIcon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import type { PendingAttachmentPreview } from "@stores/objects/QueuedMessage";
import { UserProfilePopoutTrigger } from "../Profile/popout/UserProfilePopoutTrigger";
import { shouldHideInviteUrlContent } from "@mutualzz/client";
import { useTranslation } from "react-i18next";
import { Paper } from "../Paper";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const GIF_URL_PATTERN =
  /^https?:\/\/(klipy\.com\/gifs\/|tenor\.com\/|c\.tenor\.com\/|media\.tenor\.com\/|giphy\.com\/|media\.giphy\.com\/|i\.giphy\.com\/|imgur\.com\/|i\.imgur\.com\/|redgifs\.com\/|.*\.gif(\?\S*)?$)\S*$/i;

const isPointOverText = (x: number, y: number) => {
  const caret = document.caretPositionFromPoint(x, y);
  if (!caret || caret.offsetNode.nodeType !== Node.TEXT_NODE) return false;
  const length = caret.offsetNode.textContent?.length ?? 0;
  const start = Math.max(0, Math.min(caret.offset, length) - 1);
  const range = document.createRange();
  range.setStart(caret.offsetNode, start);
  range.setEnd(caret.offsetNode, Math.min(length, start + 2));
  return Array.from(range.getClientRects()).some(
    (rect) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
  );
};

const PendingAttachments = observer(
  ({
    attachments,
    progress
  }: {
    attachments: PendingAttachmentPreview[];
    progress: number;
  }) => {
    const { theme } = useTheme();
    return (
      <Stack
        direction="column"
        alignContent="flex-start"
        flexWrap="wrap"
        spacing={1}
        pb={0.25}
      >
        {attachments.map((attachment, i) => {
          const isImage = attachment.type.startsWith("image/");
          return (
            <Box key={i} position="relative">
              {isImage && attachment.previewUrl ? (
                <Paper
                  position="relative"
                  lineHeight={0}
                  borderRadius={6}
                  overflow="hidden"
                  maxWidth={300}
                  maxHeight={200}
                >
                  <img
                    src={attachment.previewUrl}
                    alt={attachment.name}
                    css={{
                      maxWidth: 300,
                      maxHeight: 200,
                      objectFit: "contain",
                      display: "block",
                      opacity: 0.5
                    }}
                  />
                  <div
                    css={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 3,
                      background: `${theme.colors.surface}88`
                    }}
                  >
                    <div
                      css={{
                        height: "100%",
                        width: `${progress}%`,
                        background: theme.colors.primary,
                        transition: "width 0.15s ease",
                        borderRadius: 2
                      }}
                    />
                  </div>
                </Paper>
              ) : (
                <div
                  css={{
                    borderRadius: 8,
                    border: `1px solid ${theme.colors.surface}`,
                    padding: `${theme.spacing(1.75)} ${theme.spacing(2.5)}`,
                    minWidth: 180,
                    maxWidth: 300,
                    background: "transparent",
                    overflow: "hidden",
                    position: "relative"
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <div
                      css={{
                        width: 30,
                        height: 30,
                        borderRadius: 6,
                        background: `${theme.colors.info}22`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        color: theme.colors.info
                      }}
                    >
                      <FileIcon size={15} weight="fill" />
                    </div>
                    <Stack spacing={0} css={{ minWidth: 0 }}>
                      <Typography
                        level="body-sm"
                        fontWeight="semiBold"
                        css={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {attachment.name}
                      </Typography>
                      <Typography level="body-xs" textColor="muted">
                        {formatBytes(attachment.size)}
                      </Typography>
                    </Stack>
                  </Stack>
                  <div
                    css={{
                      marginTop: theme.spacing(1.5),
                      height: 3,
                      borderRadius: 2,
                      background: `${theme.colors.surface}`,
                      overflow: "hidden"
                    }}
                  >
                    <div
                      css={{
                        height: "100%",
                        width: `${progress}%`,
                        background: theme.colors.primary,
                        transition: "width 0.15s ease",
                        borderRadius: 2
                      }}
                    />
                  </div>
                </div>
              )}
            </Box>
          );
        })}
      </Stack>
    );
  }
);

interface Props {
  message: MessageLike;
  repliedMessage?: MessageObject;
  header?: boolean;
  showAvatar?: boolean;
  compact?: boolean;
}

export const Message = observer(
  ({
    message,
    repliedMessage,
    header,
    showAvatar = !!header,
    compact = false
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { openContextMenu } = useMenu();
    const channel =
      (message.channelId ? app.channels.get(message.channelId) : undefined) ??
      app.channels.active;
    const space = message.spaceId ? app.spaces.get(message.spaceId) : null;
    const me = space?.members.me;
    const showLinkEmbeds = app.settings?.showLinkEmbeds ?? true;
    const isInNsfwChannel = message.channelId
      ? !!app.channels.get(message.channelId)?.isNsfw
      : false;

    const isSent = message instanceof MessageObject;
    const isEphemeral = isSent && message.isEphemeral;
    const isEditing = isSent && message.editing;
    const wasEditingRef = useRef(isEditing);

    useEffect(() => {
      const editingJustEnded = wasEditingRef.current && !isEditing;
      wasEditingRef.current = isEditing;
      if (!editingJustEnded) return;

      const wrapper = document.getElementById(`message-${message.id}`);
      if (!wrapper) return;

      const activeElement = document.activeElement;
      const focusWasLost =
        !activeElement ||
        activeElement === document.body ||
        wrapper.contains(activeElement);
      if (focusWasLost) wrapper.focus({ preventScroll: true });
    }, [isEditing, message.id]);

    const hideSwitcher = () => {
      if (!app.memberListVisible) {
        app.setHideSwitcher(true);
      }
    };

    const showSwitcher = () => {
      if (!app.memberListVisible) {
        app.setHideSwitcher(false);
      }
    };

    const handleJumpToReplied = () => {
      if (!repliedMessage || !channel) return;
      app.requestJumpToMessage(channel.id, repliedMessage.id);
    };

    const isFailed =
      message instanceof QueuedMessage &&
      message.status === QueuedMessageStatus.Failed;

    const stickerExpressions =
      "expressions" in message
        ? message.expressions.filter((e) => e.type === ExpressionType.Sticker)
        : [];

    const hasProperMention =
      message instanceof MessageInstance &&
      message.mentions.some(
        (mention) =>
          // Check if the user has been mentioned
          (mention.type === "user" && mention.id === app.account?.id) ||
          // Check if here or everyone was mentioned
          mention.type === "here" ||
          mention.type === "everyone" ||
          // Check if a role has been mentioned that the user belongs to
          (mention.type === "role" && me?.roles.has(mention.id))
      );

    const children = (
      <MessageBase
        onMouseEnter={hideSwitcher}
        onMouseLeave={showSwitcher}
        onDoubleClick={(event) => {
          if (isPointOverText(event.clientX, event.clientY)) return;
          window.getSelection()?.removeAllRanges();
          if (isSent && !message.editing && !isEphemeral) {
            if (message.authorId !== app.account?.id)
              app.setReplyingTo(message);

            if (message.authorId === app.account?.id) message.setEditing(true);
          }
        }}
        onContextMenu={(event) => {
          if (!isSent || message.editing) return;

          openContextMenu(event, {
            type: "message",
            message
          });
        }}
        header={header}
        highlight={hasProperMention ? theme.colors.warning : isEphemeral}
        css={{
          fontSize: "calc(1em * var(--chat-font-scale, 1))",
          "&:hover time, &:hover .edited": { opacity: 1 }
        }}
      >
        {header && message.type === MessageType.Reply && (
          <ReplySection
            onClick={repliedMessage ? handleJumpToReplied : undefined}
            style={{ cursor: repliedMessage ? "pointer" : "default" }}
          >
            <ReplyConnectorArea>
              <ReplyConnectorLine />
            </ReplyConnectorArea>
            <ReplyContent>
              {repliedMessage ? (
                <>
                  {!compact && (
                    <UserAvatar
                      user={repliedMessage.author}
                      member={repliedMessage.member}
                      size="sm"
                    />
                  )}
                  <ReplyAuthorName>
                    <Typography textColor="muted" level="body-xs">
                      {isSystemUser(repliedMessage.author) &&
                      !isSystemMessageType(repliedMessage.type) ? (
                        t("unknown")
                      ) : (
                        <UserDisplayName
                          userId={repliedMessage.author?.id}
                          nameStyle={resolveNameStyle(
                            repliedMessage.member,
                            repliedMessage.author
                          )}
                        >
                          {repliedMessage.author?.displayName ??
                            t(missingAuthorKey(repliedMessage))}
                        </UserDisplayName>
                      )}
                    </Typography>
                    <RoleIcon
                      role={repliedMessage.member?.iconRole}
                      size="1.1em"
                    />
                  </ReplyAuthorName>
                  <ReplyContentText>
                    {isMemberJoinMessage(repliedMessage) ? (
                      <Typography textColor="muted" level="body-xs">
                        {t(
                          `system.memberJoin.lines.${memberJoinLineIndex(repliedMessage.id)}`,
                          {
                            name:
                              repliedMessage.member?.displayName ??
                              repliedMessage.author?.displayName ??
                              t(missingAuthorKey(repliedMessage))
                          }
                        )}
                      </Typography>
                    ) : (
                      <MarkdownRenderer
                        role="preview"
                        textColor="muted"
                        level="body-xs"
                        value={repliedMessage.content ?? ""}
                        spaceId={message.channel?.spaceId ?? null}
                      />
                    )}
                  </ReplyContentText>
                </>
              ) : (
                <Typography
                  textColor="muted"
                  level="body-xs"
                  fontStyle="italic"
                >
                  {t(
                    message.isReplyBlocked
                      ? "reply.blockedMessage"
                      : "reply.replyPreviewMissing"
                  )}
                </Typography>
              )}
            </ReplyContent>
          </ReplySection>
        )}

        {header && isSent && message.interaction && (
          <CommandUsedLine
            interaction={message.interaction}
            space={space}
            compact={compact}
          />
        )}

        <MessageRow header={header && !compact}>
          <MessageInfo>
            {compact || !showAvatar ? (
              <MessageDetails message={message} position="left" />
            ) : (
              header && (
                <UserProfilePopoutTrigger
                  placement="right"
                  user={message.author}
                >
                  <UserAvatar
                    user={message.author}
                    member={message.member}
                    size="lg"
                    css={message.author ? { cursor: "pointer" } : undefined}
                  />
                </UserProfilePopoutTrigger>
              )
            )}
          </MessageInfo>
          <MessageContent>
            {header && !compact && (
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
                flexShrink={0}
                minWidth={0}
              >
                <MessageAuthor message={message} space={space} />
                <Typography level="body-sm" textColor="muted">
                  ·
                </Typography>
                <MessageDetails message={message} position="top" />
              </Stack>
            )}

            <MessageContentText
              data-message-text
              sending={
                "status" in message &&
                message.status === QueuedMessageStatus.Sending
              }
            >
              {compact && header && (
                <Stack
                  flexShrink={0}
                  direction="row"
                  alignItems="baseline"
                  pb={0.25}
                >
                  <MessageAuthor message={message} space={space} />
                </Stack>
              )}

              {stickerExpressions.length > 0 && (
                <Stack direction="row" spacing={1} flexWrap="wrap" mb={1}>
                  {stickerExpressions.map((sticker) => (
                    <MessageSticker key={sticker.id} sticker={sticker} />
                  ))}
                </Stack>
              )}

              {isSent && message.commandState && (
                <CommandStateText
                  state={message.commandState}
                  botName={
                    message.member?.displayName ??
                    message.author?.displayName ??
                    t(missingAuthorKey(message))
                  }
                />
              )}

              {isSent && message.editing ? (
                <MessageInput
                  channel={channel}
                  message={message}
                  onStopEditing={() => message.setEditing(false)}
                />
              ) : (
                message.content &&
                (() => {
                  const hasGifEmbed =
                    "embeds" in message &&
                    message.embeds?.some((e) => e.type === "gifv");

                  const isOnlyGifUrl =
                    hasGifEmbed &&
                    GIF_URL_PATTERN.test(message.content.trim()) &&
                    !message.content.trim().includes(" ");

                  const hideInviteUrl =
                    "codedLinks" in message &&
                    shouldHideInviteUrlContent(
                      message.content,
                      message.codedLinks?.length ?? 0
                    );

                  if (isOnlyGifUrl || hideInviteUrl) return null;
                  return (
                    <Stack
                      alignItems={compact ? "flex-start" : "center"}
                      spacing={1.25}
                    >
                      <MarkdownRenderer
                        textColor={isFailed ? theme.colors.danger : "primary"}
                        value={message.content}
                        spaceId={message.channel?.spaceId ?? null}
                        channelId={message.channelId}
                      />
                      {isSent && message.edited && (
                        <Tooltip
                          placement="right"
                          content={dayjs(message.updatedAt).format(
                            "dddd, MMMM D, YYYY h:mm A"
                          )}
                          offset={8}
                        >
                          <Typography
                            textColor="muted"
                            ml={0.25}
                            level="body-xs"
                          >
                            {t("message.edited")}
                          </Typography>
                        </Tooltip>
                      )}
                    </Stack>
                  );
                })()
              )}
            </MessageContentText>

            {isSent && message.attachments.length > 0 && (
              <Stack
                direction="column"
                alignContent="flex-start"
                flexWrap="wrap"
                spacing={1}
                pb={0.25}
              >
                {message.attachments.map((attachment) => (
                  <NsfwMediaBlur
                    key={attachment.id}
                    active={!!attachment.nsfw && !isInNsfwChannel}
                  >
                    <MessageAttachment attachment={attachment} />
                  </NsfwMediaBlur>
                ))}
              </Stack>
            )}

            {message instanceof QueuedMessage &&
              message.pendingAttachments.length > 0 && (
                <PendingAttachments
                  attachments={message.pendingAttachments}
                  progress={message.progress}
                />
              )}

            {"embeds" in message &&
              showLinkEmbeds &&
              message.embeds.length > 0 && (
                <Stack pb={0.25}>
                  {message.embeds.map((embed, index) => (
                    <NsfwMediaBlur
                      key={index}
                      active={!!embed.nsfw && !isInNsfwChannel}
                    >
                      <MessageEmbed embed={embed} />
                    </NsfwMediaBlur>
                  ))}
                </Stack>
              )}

            {"codedLinks" in message && message.codedLinks.length > 0 && (
              <Stack pb={0.25} spacing={1}>
                {message.codedLinks.map((link) => (
                  <CodedLinkPreview key={link.code} link={link} />
                ))}
              </Stack>
            )}

            {isSent && message.components.length > 0 && (
              <MessageComponents message={message} />
            )}

            {isSent && <ThreadChip message={message} />}
            {isSent && <MessageReactions message={message} />}
            {isEphemeral && (
              <EphemeralFooter onDismiss={() => message.dismiss()} />
            )}
          </MessageContent>
        </MessageRow>
      </MessageBase>
    );

    return (
      <MessageToolbar
        header={header}
        message={message}
        disabled={isEphemeral || (!isSent && !isFailed)}
      >
        {children}
      </MessageToolbar>
    );
  }
);
