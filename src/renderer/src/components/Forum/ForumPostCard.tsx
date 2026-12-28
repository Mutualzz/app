import { missingAuthorKey } from "@utils/missingAuthor";
import { Paper } from "@components/Paper";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { ForumAppliedTags } from "@components/Forum/ForumTags";
import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { MessageReactionPill } from "@components/Message/MessageReactionPill";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor, reactionEmojisMatch } from "@mutualzz/client";
import type { APIAttachment, APIForum } from "@mutualzz/types";
import type { Theme } from "@emotion/react";
import { formatColor, styled, type ColorLike } from "@mutualzz/ui-core";
import { Box, IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  ChatCircleIcon,
  ChatTeardropTextIcon,
  LockSimpleIcon,
  PushPinIcon
} from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import { forumEmojiToReaction } from "@utils/forums";
import { openThread } from "@utils/threads";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

const THUMBNAIL_SIZE = 80;
const GALLERY_IMAGE_HEIGHT = 168;

const EmptyReactionButton = styled("button")(({ theme }: { theme: Theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing(1.5),
  height: 28,
  padding: `0 ${theme.spacing(2)}`,
  borderRadius: 8,
  border: `1px solid ${formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })}`,
  background: formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
  cursor: "pointer",
  "&:hover": {
    background: formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" })
  }
}));

const ThumbnailImage = styled("img")({
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block"
});

export const forumPostThumbnail = (message: Message | null) =>
  message?.attachments.find(
    (attachment: APIAttachment) =>
      attachment.contentType.startsWith("image/") &&
      !attachment.spoiler &&
      !attachment.nsfw &&
      !attachment.nsfwStatus &&
      !!attachment.url
  ) ?? null;

const DefaultReaction = observer(
  ({ message, forum }: { message: Message; forum: APIForum }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const emoji = forumEmojiToReaction(
      app,
      forum.defaultReactionEmojiId,
      forum.defaultReactionEmojiName
    );
    if (!emoji) return null;

    const reaction = message.reactions.find((existing) =>
      reactionEmojisMatch(existing.emoji, emoji)
    );

    return (
      <Box
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {reaction ? (
          <MessageReactionPill message={message} reaction={reaction} />
        ) : (
          <EmptyReactionButton
            type="button"
            aria-label={t("a11y.toggleReaction", { value: 0 })}
            onClick={() => void message.toggleReaction(emoji)}
          >
            <MessageReactionEmoji emoji={emoji} />
            <Typography level="body-sm" lineHeight={1} textColor="inherit">
              0
            </Typography>
          </EmptyReactionButton>
        )}
      </Box>
    );
  }
);

interface Props {
  post: Channel;
  forum: APIForum | undefined;
  layout: "list" | "gallery";
}

export const ForumPostCard = observer(({ post, forum, layout }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { openContextMenu } = useMenu();
  const { theme } = useTheme();
  const firstMessage = app.channels.forumFirstMessage(post.id);
  const thumbnail = forumPostThumbnail(firstMessage);
  const readState = app.readStates.get(post.id);
  const isUnread = !!readState?.isUnread;
  const isOpen = app.openThreadId === post.id;
  const replyCount = Math.max((post.thread?.messageCount ?? 1) - 1, 0);
  const authorMember = firstMessage
    ? post.space?.members.peek(firstMessage.authorId)
    : undefined;
  const authorName =
    authorMember?.displayName ??
    firstMessage?.author?.displayName ??
    t(missingAuthorKey(firstMessage));
  const authorColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor: theme.typography.colors.primary || "#dbdee1",
    roleColor: authorMember?.highestRole?.color,
    accentColor: firstMessage?.author?.accentColor
  }) as ColorLike;
  const preview = firstMessage?.content
    ? firstMessage.content.replace(/\s*\n+\s*/g, " ")
    : null;
  const lastActivity = post.thread?.lastActivityAt ?? post.createdAt;
  const appliedTagIds = post.thread?.appliedTagIds ?? [];
  const isGallery = layout === "gallery";

  const open = () => void openThread(app, post.id);
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    open();
  };

  const tagsRow = (post.isPinnedPost ||
    (forum && appliedTagIds.length > 0)) && (
    <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
      {post.isPinnedPost && (
        <IconSlot size={16} color="primary" aria-label={t("forum.pinned")}>
          <PushPinIcon weight="fill" />
        </IconSlot>
      )}
      {forum && appliedTagIds.length > 0 && (
        <ForumAppliedTags tags={forum.tags} appliedTagIds={appliedTagIds} />
      )}
    </Stack>
  );

  const title = (
    <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
      {post.threadLocked && (
        <IconSlot size={14} css={{ opacity: 0.7, flexShrink: 0 }}>
          <LockSimpleIcon weight="fill" />
        </IconSlot>
      )}
      <Typography
        level="title-md"
        weight={isUnread ? 700 : 600}
        textColor={isUnread || isOpen ? "primary" : "secondary"}
        css={{
          display: "-webkit-box",
          WebkitLineClamp: isGallery ? 2 : 1,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          overflowWrap: "anywhere"
        }}
      >
        {post.name}
      </Typography>
    </Stack>
  );

  const previewLine = (
    <Typography
      level="body-sm"
      textColor="muted"
      css={{
        display: "-webkit-box",
        WebkitLineClamp: isGallery ? 2 : 1,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
        overflowWrap: "anywhere",
        "& p, & div": { display: "inline", margin: 0 }
      }}
    >
      {firstMessage ? (
        <>
          <Typography level="body-sm" weight={600} textColor={authorColor}>
            {authorName}
          </Typography>
          {preview && (
            <>
              {": "}
              <MarkdownRenderer
                role="preview"
                level="body-sm"
                textColor="muted"
                value={preview}
                spaceId={post.spaceId}
                css={{ display: "inline" }}
              />
            </>
          )}
        </>
      ) : (
        t("forum.firstMessageDeleted")
      )}
    </Typography>
  );

  const footer = (
    <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap">
      {firstMessage && forum && (
        <DefaultReaction message={firstMessage} forum={forum} />
      )}
      <Stack direction="row" alignItems="center" spacing={1}>
        <IconSlot size={16} css={{ opacity: 0.7 }}>
          <ChatCircleIcon weight="fill" />
        </IconSlot>
        <Typography level="body-sm" textColor="muted">
          {replyCount}
        </Typography>
      </Stack>
      <Typography level="body-sm" textColor="muted">
        {"\u2022"}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {dayjs(lastActivity).fromNow()}
      </Typography>
    </Stack>
  );

  return (
    <Paper
      role="button"
      tabIndex={0}
      aria-label={post.name ?? undefined}
      aria-current={isOpen || undefined}
      onClick={open}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) =>
        openContextMenu(event, { type: "thread", thread: post })
      }
      surfaceRole="card"
      elevation={app.settings?.preferEmbossed ? 3 : 1}
      borderRadius={8}
      direction="column"
      overflow="hidden"
      css={{
        cursor: "pointer",
        outlineOffset: 2,
        borderColor: isOpen ? theme.colors.primary : undefined,
        transition: "background 120ms ease",
        "&:hover": {
          background: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa"
          })
        }
      }}
    >
      {isGallery ? (
        <>
          <Box
            height={GALLERY_IMAGE_HEIGHT}
            display="flex"
            alignItems="center"
            justifyContent="center"
            overflow="hidden"
            css={{
              background: formatColor(theme.colors.neutral, {
                alpha: 10,
                format: "hexa"
              })
            }}
          >
            {thumbnail ? (
              <ThumbnailImage src={thumbnail.url} alt="" loading="lazy" />
            ) : (
              <IconSlot size={40} css={{ opacity: 0.35 }}>
                <ChatTeardropTextIcon weight="fill" />
              </IconSlot>
            )}
          </Box>
          <Stack direction="column" spacing={1.5} p={3} flex={1}>
            {tagsRow}
            {title}
            {previewLine}
            <Box flex={1} />
            {footer}
          </Stack>
        </>
      ) : (
        <Stack
          direction="row"
          alignItems="center"
          spacing={4}
          px={4}
          py={3}
          minWidth={0}
        >
          <Stack direction="column" spacing={1.5} flex={1} minWidth={0}>
            {tagsRow}
            {title}
            {previewLine}
            {footer}
          </Stack>
          {thumbnail && (
            <Box
              width={THUMBNAIL_SIZE}
              height={THUMBNAIL_SIZE}
              flexShrink={0}
              borderRadius={8}
              overflow="hidden"
            >
              <ThumbnailImage src={thumbnail.url} alt="" loading="lazy" />
            </Box>
          )}
        </Stack>
      )}
    </Paper>
  );
});
