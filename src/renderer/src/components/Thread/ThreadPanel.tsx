import { Paper } from "@components/Paper";
import { PanelResizeBar } from "@components/PanelResizeBar";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { MessageList } from "@components/Message/MessageList";
import {
  MessageInput,
  type MessageInputHandle
} from "@components/Message/MessageInput";
import { ChannelFileDropZone } from "@components/Channel/ChannelFileDropZone";
import { useAppStore } from "@hooks/useStores";
import { useForum } from "@hooks/useForum";
import { ForumAppliedTags } from "@components/Forum/ForumTags";
import { useMenu } from "@contexts/ContextMenu.context";
import { Box, Button, IconSlot, Stack, Typography } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import {
  ArchiveIcon,
  ArrowsOutSimpleIcon,
  ChatsCircleIcon,
  ChatTeardropTextIcon,
  DotsThreeIcon,
  LockKeyIcon,
  LockSimpleIcon,
  PushPinIcon,
  XIcon
} from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { errorMessage, threadLabelKey } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  thread: Channel;
}

export const ThreadPanel = observer(({ thread }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { openContextMenu } = useMenu();
  const navigate = useNavigate();
  const messageInputRef = useRef<MessageInputHandle>(null);
  const me = thread.space?.members.me;
  const canManage = !!me?.canManageThreads(thread);
  const canSend =
    !!me?.canSendMessages(thread) && (!thread.threadLocked || canManage);
  const { data: forum } = useForum(thread.isForumPost ? thread.parentId : null);
  const appliedTagIds = thread.thread?.appliedTagIds ?? [];

  const { mutate: join, isPending: isJoining } = useMutation({
    mutationKey: ["join-thread", thread.id],
    mutationFn: () => app.channels.joinThread(thread.id),
    onError: (error) => toast.error(errorMessage(error, t("threads.failed")))
  });

  const handleRequestEditLatest = useCallback(() => {
    const accountId = app.account?.id;
    if (!accountId) return;
    const latestMine = [...thread.messages.all]
      .filter(
        (message) => message.authorId === accountId && !!message.content?.trim()
      )
      .sort(
        (first, second) =>
          second.createdAt.getTime() - first.createdAt.getTime()
      )[0];
    if (!latestMine) return;
    thread.messages.all.forEach((message) => message.setEditing(false));
    latestMine.setEditing(true);
  }, [app.account?.id, thread.messages.all]);

  return (
    <Paper
      surfaceRole="chrome"
      elevation={0}
      direction="column"
      flex={`0 0 ${app.threadPanelWidth}px`}
      maxWidth="60%"
      position="relative"
      overflow="hidden"
      minHeight={0}
      borderTop="0 !important"
      borderRight="0 !important"
      borderBottom="0 !important"
    >
      <PanelResizeBar
        edge="left"
        width={app.threadPanelWidth}
        onResize={(width) => app.setThreadPanelWidth(width)}
        onReset={() => app.resetThreadPanelWidth()}
        measureParent
      />
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        px={2.5}
        py={1.75}
        flexShrink={0}
      >
        <IconSlot size={18}>
          {thread.isPrivateThread ? (
            <LockKeyIcon weight="fill" />
          ) : thread.isPinnedPost ? (
            <PushPinIcon weight="fill" />
          ) : thread.isForumPost ? (
            <ChatTeardropTextIcon weight="fill" />
          ) : (
            <ChatsCircleIcon weight="fill" />
          )}
        </IconSlot>
        <Typography
          level="label-sm"
          weight="bold"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          css={{ flex: 1, minWidth: 0 }}
        >
          {thread.name}
        </Typography>
        {thread.threadLocked && (
          <Tooltip content={t("threads.lockedBadge")}>
            <IconSlot size={16} css={{ opacity: 0.7 }}>
              <LockSimpleIcon weight="fill" />
            </IconSlot>
          </Tooltip>
        )}
        {thread.threadArchived && (
          <Tooltip content={t("threads.archived")}>
            <IconSlot size={16} css={{ opacity: 0.7 }}>
              <ArchiveIcon weight="fill" />
            </IconSlot>
          </Tooltip>
        )}
        {!thread.threadJoined && !thread.isPrivateThread && (
          <Button size="sm" loading={isJoining} onClick={() => join()}>
            {t("threads.join")}
          </Button>
        )}
        <Tooltip content={t(threadLabelKey(thread, "settings"))}>
          <IconButton
            size="sm"
            aria-label={t(threadLabelKey(thread, "settings"))}
            onClick={(event) =>
              openContextMenu(event, { type: "thread", thread })
            }
          >
            <DotsThreeIcon weight="bold" />
          </IconButton>
        </Tooltip>
        {thread.spaceId && (
          <Tooltip content={t("threads.openFullView")}>
            <IconButton
              size="sm"
              aria-label={t("threads.openFullView")}
              onClick={() => {
                app.setOpenThreadId(null);
                navigate({
                  to: "/spaces/$spaceId/$channelId",
                  params: { spaceId: thread.spaceId!, channelId: thread.id }
                });
              }}
            >
              <ArrowsOutSimpleIcon weight="bold" />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip content={t(threadLabelKey(thread, "close"))}>
          <IconButton
            size="sm"
            aria-label={t(threadLabelKey(thread, "close"))}
            onClick={() => app.setOpenThreadId(null)}
          >
            <XIcon weight="bold" />
          </IconButton>
        </Tooltip>
      </Stack>
      {forum && appliedTagIds.length > 0 && (
        <Box px={2.5} pb={1.5} flexShrink={0}>
          <ForumAppliedTags tags={forum.tags} appliedTagIds={appliedTagIds} />
        </Box>
      )}
      <Stack
        direction="column"
        flex="1 1 auto"
        minHeight={0}
        position="relative"
      >
        <ChannelFileDropZone
          channel={thread}
          onDropFiles={(files) => messageInputRef.current?.addFiles(files)}
        >
          <MessageList channel={thread} />
          {(thread.threadArchived || thread.threadLocked) && (
            <Typography level="body-xs" textColor="muted" px={2.5} pb={1}>
              {thread.threadLocked
                ? t(threadLabelKey(thread, "lockedNotice"))
                : t(threadLabelKey(thread, "archivedNotice"))}
            </Typography>
          )}
          {canSend && (
            <MessageInput
              key={thread.id}
              ref={messageInputRef}
              channel={thread}
              onRequestEditLatest={handleRequestEditLatest}
            />
          )}
        </ChannelFileDropZone>
      </Stack>
    </Paper>
  );
});
