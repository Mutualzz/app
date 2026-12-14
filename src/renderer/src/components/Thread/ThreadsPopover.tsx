import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { useMenu } from "@contexts/ContextMenu.context";
import {
  Button,
  ButtonGroup,
  IconSlot,
  Popover,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { styled } from "@mutualzz/ui-core";
import type { Channel } from "@stores/objects/Channel";
import {
  ArchiveIcon,
  ChatsCircleIcon,
  LockKeyIcon,
  LockSimpleIcon
} from "@phosphor-icons/react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { openThread } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CreateThreadModal } from "./CreateThreadModal";

interface Props {
  channel: Channel;
}

const THREADS_PANEL_WIDTH_PX = 400;

const ThreadList = styled(Stack)({
  flex: "1 1 auto",
  minHeight: 0,
  maxHeight: "min(60vh, 520px)",
  overflowY: "auto",
  overflowX: "hidden"
});

const ThreadRow = observer(
  ({ thread, onOpen }: { thread: Channel; onOpen: () => void }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { openContextMenu } = useMenu();
    const unread = !!app.readStates.get(thread.id)?.isUnread;

    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        px={2}
        py={1.25}
        role="button"
        tabIndex={0}
        css={{
          cursor: "pointer",
          borderRadius: 6,
          "&:hover": { background: "rgba(255, 255, 255, 0.05)" }
        }}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === "Enter") onOpen();
        }}
        onContextMenu={(event) =>
          openContextMenu(event, { type: "thread", thread })
        }
      >
        <IconSlot size={18}>
          {thread.isPrivateThread ? (
            <LockKeyIcon weight="fill" />
          ) : (
            <ChatsCircleIcon weight="fill" />
          )}
        </IconSlot>
        <Stack direction="column" flex={1} minWidth={0}>
          <Typography
            level="body-sm"
            weight={unread ? "bold" : 500}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {thread.name}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("threads.messages", {
              count: thread.thread?.messageCount ?? 0
            })}
          </Typography>
        </Stack>
        {thread.threadLocked && (
          <IconSlot size={14} css={{ opacity: 0.6 }}>
            <LockSimpleIcon weight="fill" />
          </IconSlot>
        )}
        {thread.threadArchived && (
          <IconSlot size={14} css={{ opacity: 0.6 }}>
            <ArchiveIcon weight="fill" />
          </IconSlot>
        )}
      </Stack>
    );
  }
);

export const ThreadsPopover = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<"active" | "archived">("active");
  const me = channel.space?.members.me;
  const canCreate = !!me?.canCreateThread(channel);

  useQuery({
    queryKey: ["threads", channel.id, "active"],
    queryFn: async () => {
      await app.channels.fetchThreads(channel.id, false);
      return true;
    },
    enabled: isOpen
  });

  const archivedQuery = useInfiniteQuery({
    queryKey: ["threads", channel.id, "archived"],
    queryFn: ({ pageParam }) =>
      app.channels.fetchThreads(
        channel.id,
        true,
        pageParam ? new Date(pageParam) : null
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore) return undefined;
      const oldest = lastPage.threads[lastPage.threads.length - 1];
      return oldest?.thread?.archivedAt?.toISOString() ?? undefined;
    },
    enabled: isOpen && tab === "archived"
  });

  const activeThreads = app.channels
    .activeThreadsForParent(channel.id)
    .filter((thread) => !me || me.canViewChannel(thread));
  const archivedIds = new Set(
    (archivedQuery.data?.pages ?? []).flatMap((page) =>
      page.threads.map((thread) => thread.id)
    )
  );
  const archivedThreads = app.channels
    .threadsForParent(channel.id)
    .filter((thread) => thread.threadArchived && archivedIds.has(thread.id))
    .sort(
      (first, second) =>
        (second.thread?.archivedAt?.getTime() ?? 0) -
        (first.thread?.archivedAt?.getTime() ?? 0)
    );
  const shown = tab === "active" ? activeThreads : archivedThreads;

  const open = (thread: Channel) => {
    setIsOpen(false);
    void openThread(app, thread.id);
  };

  return (
    <Popover
      placement="bottom"
      p={0}
      width={THREADS_PANEL_WIDTH_PX}
      surfaceRole="popout"
      elevation={8}
      closeOnClickOutside
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      css={{ whiteSpace: "normal", overflow: "hidden" }}
      trigger={
        <IconButton aria-label={t("threads.title")}>
          <ChatsCircleIcon weight="fill" />
        </IconButton>
      }
    >
      <Stack direction="column" width={THREADS_PANEL_WIDTH_PX}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          px={2}
          py={1.75}
          css={{ borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}
        >
          <IconSlot size={18}>
            <ChatsCircleIcon weight="fill" />
          </IconSlot>
          <Typography level="label-sm" weight="bold" flex={1}>
            {t("threads.title")}
          </Typography>
          <ButtonGroup size="sm">
            <Button
              color={tab === "active" ? "primary" : "neutral"}
              onClick={() => setTab("active")}
            >
              {t("threads.active")}
            </Button>
            <Button
              color={tab === "archived" ? "primary" : "neutral"}
              onClick={() => setTab("archived")}
            >
              {t("threads.archived")}
            </Button>
          </ButtonGroup>
          {canCreate && (
            <Button
              size="sm"
              onClick={() => {
                setIsOpen(false);
                openModal(
                  `create-thread-${channel.id}`,
                  <CreateThreadModal parent={channel} />
                );
              }}
            >
              {t("threads.create")}
            </Button>
          )}
        </Stack>
        {shown.length === 0 ? (
          <Typography
            level="body-sm"
            textColor="muted"
            textAlign="center"
            px={3}
            py={5}
          >
            {tab === "active"
              ? t("threads.emptyActive")
              : t("threads.emptyArchived")}
          </Typography>
        ) : (
          <ThreadList direction="column" p={1}>
            {shown.map((thread) => (
              <ThreadRow
                key={thread.id}
                thread={thread}
                onOpen={() => open(thread)}
              />
            ))}
            {tab === "archived" && archivedQuery.hasNextPage && (
              <Button
                size="sm"
                color="neutral"
                loading={archivedQuery.isFetchingNextPage}
                onClick={() => void archivedQuery.fetchNextPage()}
              >
                {t("threads.loadMore")}
              </Button>
            )}
          </ThreadList>
        )}
      </Stack>
    </Popover>
  );
});
