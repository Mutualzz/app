import { useLatestRef } from "@hooks/useLatestRef";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelNameInText } from "@components/Channel/ChannelNameInText";
import { Paper } from "@components/Paper";
import { MessageListSkeleton } from "@components/Skeletons";
import { Logger } from "@mutualzz/logger";
import { Avatar, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { MessageRow } from "@stores/Message.store";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent,
  useMemo,
  useState
} from "react";
import useResizeObserver from "use-resize-observer";
import { MessageListRow } from "@components/Message/MessageListRow";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { UserAvatar } from "@components/User/UserAvatar";
import { DMGroupAvatar } from "@components/DMChannel/DMGroupAvatar";
import {
  ArrowDownIcon,
  ChatsCircleIcon,
  ChatTeardropTextIcon,
  HashIcon
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { jumpToChannelMessage } from "@utils/jumpToChannelMessage";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useMenu } from "@contexts/ContextMenu.context";
import { toast } from "react-toastify";
import { Virtuoso, type VirtuosoHandle } from "react-virtuoso";
import { isGlidingToBottom } from "@utils/sendFlight";

interface Props {
  channel?: Channel | null;
}

export const MessageAreaWidthContext = createContext(0);
export const MESSAGE_AREA_PADDING = 82;

const LOAD_MORE_DISTANCE = 400;

// Arbitrary large number for infinite scroll to start from the bottom of the list
const START_INDEX = 1_000_000;

const RETAINED_MESSAGE_COUNT = 100;
const MAX_SAVED_SCROLL_ANCHORS = 10;

interface ScrollAnchor {
  rowKey: string;
  hiddenPixels: number;
}

interface MessageListContext {
  channel?: Channel | null;
  isDM: boolean;
  isGroupDM: boolean;
  canReadHistory: boolean;
  hasMore: boolean;
  isLoading: boolean;
  loadingLabel: string;
}

const savedScrollAnchors = new Map<string, ScrollAnchor>();

const SpaceEndMessage = ({
  channel,
  canReadHistory
}: {
  channel: Channel | null;
  canReadHistory: boolean;
}) => {
  const { t } = useTranslation("chat");
  const isThread = channel?.isThread ?? false;
  const isForumPost = channel?.isForumPost ?? false;

  return (
    <Stack direction="column" spacing={1} mt={4} mx={4}>
      <Paper
        width={64}
        height={64}
        elevation={10}
        padding={3}
        borderRadius="50%"
        alignItems="center"
        justifyContent="center"
        display="flex"
        boxShadow="none"
      >
        {isForumPost ? (
          <ChatTeardropTextIcon size={48} weight="fill" />
        ) : isThread ? (
          <ChatsCircleIcon size={48} weight="fill" />
        ) : channel ? (
          <ChannelEntityIcon
            channel={channel}
            size={channel.hasCustomIcon ? 36 : 48}
          />
        ) : (
          <HashIcon size={48} />
        )}
      </Paper>

      {isThread ? (
        <Typography level="h1" fontWeight={700} my={2}>
          {channel?.name}
        </Typography>
      ) : (
        <Typography level="h1" fontWeight={700} my={2}>
          <ChannelNameInText
            name={channel?.name}
            spaceId={channel?.spaceId}
            format={(name) => t("empty.channel.welcome", { channel: name })}
          />
        </Typography>
      )}

      {canReadHistory && isThread ? (
        <Typography textColor="secondary">
          {t(isForumPost ? "forum.topic.start" : "empty.thread.start")}
        </Typography>
      ) : canReadHistory ? (
        <Typography textColor="secondary">
          <ChannelNameInText
            name={channel?.name}
            spaceId={channel?.spaceId}
            format={(name) => t("empty.channel.start", { channel: name })}
          />
        </Typography>
      ) : (
        <Typography textColor="secondary">
          {t("empty.channel.noHistory")}
        </Typography>
      )}
    </Stack>
  );
};

const DMEndMessage = ({
  channel,
  isGroupDM
}: {
  channel: Channel;
  isGroupDM: boolean;
}) => {
  const { t } = useTranslation("chat");
  const conversation =
    channel?.name ||
    channel?.dmRecipients?.map((r) => r.displayName).join(", ");

  return (
    <Stack direction="column" spacing={1} mt={4} mx={4}>
      {isGroupDM ? (
        channel.iconUrl ? (
          <Avatar
            src={channel.iconUrl}
            size={96}
            shape={channel.flags.has("RoundedIcon") ? "circle" : "square"}
          />
        ) : (
          <DMGroupAvatar users={channel?.dmRecipientsList || []} size={96} />
        )
      ) : (
        <UserAvatar user={channel?.dmRecipient} size={64} />
      )}

      <Typography level="h1" fontWeight={700} my={2}>
        {isGroupDM
          ? conversation
          : t("empty.dm.firstMessage", {
              name: channel?.dmRecipient?.displayName
            })}
      </Typography>

      <Typography textColor="secondary">
        {t("empty.dm.beginning", { conversation })}
      </Typography>
    </Stack>
  );
};

const MessageListHeader = ({ context }: { context: MessageListContext }) => {
  if (context.isLoading || context.hasMore)
    return (
      <MessageListSkeleton
        label={context.loadingLabel}
        count={context.isLoading ? 8 : 3}
      />
    );

  if (!context.channel) return null;

  return (
    <div style={{ display: "flow-root" }}>
      {context.isDM ? (
        <DMEndMessage channel={context.channel} isGroupDM={context.isGroupDM} />
      ) : (
        <SpaceEndMessage
          channel={context.channel}
          canReadHistory={context.canReadHistory}
        />
      )}
    </div>
  );
};

const MessageListFooter = () => <div style={{ height: 30 }} />;

interface InitialView {
  viewKey: string;
  location: {
    index: number | "LAST";
    align: "start" | "center" | "end";
    offset?: number;
  };
}

interface PrependState {
  firstItemIndex: number;
  anchorKey: string | null;
  anchorIndex: number;
}

const getNextPrependState = (
  previous: PrependState,
  rows: MessageRow[]
): PrependState => {
  const currentIndex =
    previous.anchorKey === null
      ? -1
      : rows.findIndex((row) => row.key === previous.anchorKey);
  const prependedCount =
    currentIndex === -1 ? 0 : Math.max(0, currentIndex - previous.anchorIndex);

  const anchorIndex = rows.findIndex((row) => row.blockedCount === 0);
  const anchorKey = anchorIndex === -1 ? null : rows[anchorIndex].key;

  if (
    prependedCount === 0 &&
    anchorKey === previous.anchorKey &&
    anchorIndex === previous.anchorIndex
  )
    return previous;

  return {
    firstItemIndex: previous.firstItemIndex - prependedCount,
    anchorKey,
    anchorIndex
  };
};

export const MessageList = observer(({ channel: channelProp }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const { width } = useResizeObserver<HTMLDivElement>({ ref: ref.current });
  const { t } = useTranslation("chat");
  const { openContextMenu } = useMenu();
  const logger = new Logger({ tag: "MessageList" });

  const isAtBottom = useRef(true);
  const stickToBottomRef = useRef(true);
  const virtuosoRef = useRef<VirtuosoHandle | null>(null);
  const scrollerRef = useRef<HTMLElement | null>(null);
  const rowsRef = useRef<MessageRow[]>([]);

  const [storedPrepend, setStoredPrepend] = useState<PrependState>({
    firstItemIndex: START_INDEX,
    anchorKey: null,
    anchorIndex: -1
  });

  const channel = channelProp ?? app.channels.active;

  const isDM =
    channel?.type === ChannelType.DM || channel?.type === ChannelType.GroupDM;
  const isGroupDM = channel?.type === ChannelType.GroupDM;

  const canReadHistory = isDM
    ? true
    : (() => {
        const me = channel?.space?.members.me;
        return me?.hasPermission("ReadMessageHistory", channel) ?? false;
      })();

  const messages = channel?.messages;
  const isWaiting = canReadHistory && !messages?.hasLoaded;
  const storeRows = messages?.rows;
  const viewKey = `${channel?.id}-${messages?.viewVersion}`;

  const rows = useMemo<MessageRow[]>(() => {
    if (!storeRows || isWaiting) return [];
    return canReadHistory ? storeRows : storeRows.slice(1);
  }, [storeRows, isWaiting, canReadHistory]);

  const [storedInitialView, setStoredInitialView] =
    useState<InitialView | null>(null);
  let initialView = storedInitialView;

  if (initialView?.viewKey !== viewKey) {
    const jumpRequest = app.jumpToMessage;
    const jumpIndex =
      jumpRequest && jumpRequest.channelId === channel?.id
        ? rows.findIndex(
            (row) =>
              row.blockedCount === 0 && row.message.id === jumpRequest.messageId
          )
        : -1;
    const anchor = channel ? savedScrollAnchors.get(channel.id) : undefined;
    const anchorIndex = anchor
      ? rows.findIndex((row) => row.key === anchor.rowKey)
      : -1;

    initialView = {
      viewKey,
      location:
        jumpIndex !== -1
          ? { index: jumpIndex, align: "center" }
          : anchor && anchorIndex !== -1
            ? {
                index: anchorIndex,
                align: "start",
                offset: anchor.hiddenPixels
              }
            : { index: "LAST", align: "end" }
    };
    setStoredInitialView(initialView);
  }

  const initialLocation = initialView.location;
  const isLiveRef = useLatestRef(!messages?.historyWindow);

  const prepend = getNextPrependState(storedPrepend, rows);
  if (prepend !== storedPrepend) setStoredPrepend(prepend);
  const { firstItemIndex } = prepend;

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  const keepPinnedToBottom = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !isLiveRef.current || !stickToBottomRef.current) return;
    if (isGlidingToBottom()) return;
    scroller.scrollTop = scroller.scrollHeight;
  }, [isLiveRef]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    stickToBottomRef.current = initialLocation.index === "LAST";

    let lastScrollTop = scroller.scrollTop;
    let lastScrollHeight = scroller.scrollHeight;
    let lastClientHeight = scroller.clientHeight;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY < 0 && scroller.scrollTop > 0)
        stickToBottomRef.current = false;
    };

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const sizeChanged =
        scrollHeight !== lastScrollHeight || clientHeight !== lastClientHeight;
      const movedUp = scrollTop < lastScrollTop;
      const isNearBottom = scrollHeight - scrollTop - clientHeight <= 50;

      if (movedUp && !sizeChanged) stickToBottomRef.current = false;
      else if (!movedUp && isNearBottom && isLiveRef.current)
        stickToBottomRef.current = true;

      lastScrollTop = scrollTop;
      lastScrollHeight = scrollHeight;
      lastClientHeight = clientHeight;
    };

    const resizeObserver = new ResizeObserver(keepPinnedToBottom);
    resizeObserver.observe(scroller);
    scroller
      .querySelectorAll("[data-viewport-type] > *")
      .forEach((element) =>
        resizeObserver.observe(element, { box: "border-box" })
      );

    scroller.addEventListener("wheel", handleWheel, { passive: true });
    scroller.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      resizeObserver.disconnect();
      scroller.removeEventListener("wheel", handleWheel);
      scroller.removeEventListener("scroll", handleScroll);
    };
  }, [viewKey, keepPinnedToBottom, initialLocation.index, isLiveRef]);

  const newestMessage = rows[rows.length - 1]?.message;
  const newestIsSending = !!newestMessage && "status" in newestMessage;

  useEffect(() => {
    if (!newestIsSending) return;
    stickToBottomRef.current = true;
    keepPinnedToBottom();
  }, [newestMessage?.id, newestIsSending, keepPinnedToBottom]);

  const revealMessage = useCallback((messageId: string) => {
    const rowIndex = rowsRef.current.findIndex(
      (row) => row.blockedCount === 0 && row.message.id === messageId
    );
    if (rowIndex === -1) return;

    stickToBottomRef.current = false;
    virtuosoRef.current?.scrollToIndex({ index: rowIndex, align: "center" });
  }, []);

  const readScrollAnchor = useCallback((): ScrollAnchor | null => {
    const scroller = scrollerRef.current;
    if (!scroller) return null;

    const scrollerTop = scroller.getBoundingClientRect().top;
    const rowElements =
      scroller.querySelectorAll<HTMLElement>("[data-row-key]");

    for (const rowElement of rowElements) {
      const rowRect = rowElement.getBoundingClientRect();
      if (rowRect.bottom > scrollerTop && rowElement.dataset.rowKey) {
        return {
          rowKey: rowElement.dataset.rowKey,
          hiddenPixels: scrollerTop - rowRect.top
        };
      }
    }

    return null;
  }, []);

  const saveScrollAnchor = useCallback(() => {
    if (!channel) return;

    if (isAtBottom.current && !channel.messages.historyWindow) {
      savedScrollAnchors.delete(channel.id);
      return;
    }

    const anchor = readScrollAnchor();
    if (!anchor) return;

    savedScrollAnchors.delete(channel.id);
    savedScrollAnchors.set(channel.id, anchor);

    if (savedScrollAnchors.size > MAX_SAVED_SCROLL_ANCHORS) {
      const oldestChannelId = savedScrollAnchors.keys().next().value;
      if (oldestChannelId) {
        savedScrollAnchors.delete(oldestChannelId);
        app.channels
          .get(oldestChannelId)
          ?.messages.prune(RETAINED_MESSAGE_COUNT);
      }
    }
  }, [app, channel, readScrollAnchor]);

  const needsLoad = canReadHistory && !!messages && !messages.hasLoaded;

  useEffect(() => {
    if (!needsLoad) return;

    messages?.loadInitial().catch((error) => {
      logger.error("Error loading messages", error);
    });
  }, [messages, messages?.generation, needsLoad]);

  const { mutate: sendAck } = useMutation({
    mutationFn: async (messageId: string) => {
      if (!channel?.id) return null;

      return app.rest.post(`/channels/${channel.id}/messages/${messageId}/ack`);
    }
  });

  const ackLatest = useCallback(() => {
    if (!channel?.id) return;
    if (!isAtBottom.current || channel.messages.historyWindow) return;

    const lastMessage = channel.lastMessage;
    if (!lastMessage || "status" in lastMessage) return;

    const readState = app.readStates.get(channel.id);
    if (readState?.isReadUpTo(lastMessage.id)) return;

    app.readStates.updateLocal(channel.id, lastMessage.id);
    sendAck(lastMessage.id);
  }, [
    channel?.id,
    channel?.lastMessage?.id,
    storeRows,
    sendAck,
    app.readStates
  ]);

  useEffect(() => {
    if (!channel?.id) return;
    ackLatest();
  }, [channel?.id, storeRows, ackLatest]);

  useEffect(() => {
    if (!channel) return;
    return () => {
      if (!savedScrollAnchors.has(channel.id)) {
        channel.messages.prune(RETAINED_MESSAGE_COUNT);
      }
    };
  }, [channel]);

  useEffect(() => {
    const request = app.jumpToMessage;
    if (!request || request.channelId !== channel?.id) return;

    let isCancelled = false;

    void jumpToChannelMessage(channel, request.messageId, theme, revealMessage)
      .catch(() => false)
      .then((success) => {
        if (isCancelled) return;
        app.clearJumpToMessage();
        if (!success) toast.error(t("message.jumpFailed"));
      });

    return () => {
      isCancelled = true;
    };
  }, [app, app.jumpToMessage, channel, theme, revealMessage, t]);

  const handleAtBottomChange = useCallback(
    (atBottom: boolean) => {
      isAtBottom.current = atBottom;
      if (atBottom) {
        keepPinnedToBottom();
        ackLatest();
      }
      saveScrollAnchor();
    },
    [ackLatest, saveScrollAnchor, keepPinnedToBottom]
  );

  const handleScrollingChange = useCallback(
    (scrolling: boolean) => {
      if (!scrolling) saveScrollAnchor();
    },
    [saveScrollAnchor]
  );

  const fetchOlder = useCallback(() => {
    messages?.loadOlder().catch((error) => {
      logger.error("Error loading older messages", error);
    });
  }, [messages]);

  const fetchNewer = useCallback(() => {
    messages?.loadNewer().catch((error) => {
      logger.error("Error loading newer messages", error);
    });
  }, [messages]);

  const toggleBlocked = useCallback(
    (firstMessageId: string) => {
      stickToBottomRef.current = false;
      messages?.toggleBlocked(firstMessageId);
    },
    [messages]
  );

  const hasOlder = canReadHistory && (messages?.hasOlder ?? false);
  const hasNewer = !!messages?.historyWindow;
  const isLoadingPage =
    isWaiting ||
    (messages?.isLoadingOlder ?? false) ||
    (messages?.isLoadingNewer ?? false);

  useEffect(() => {
    if ((!hasOlder && !hasNewer) || isLoadingPage) return;

    const timer = setTimeout(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;

      const distanceFromBottom =
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
      if (hasOlder && scroller.scrollTop < LOAD_MORE_DISTANCE) fetchOlder();
      if (hasNewer && distanceFromBottom < LOAD_MORE_DISTANCE) fetchNewer();
    }, 250);

    return () => clearTimeout(timer);
  }, [rows, hasOlder, hasNewer, isLoadingPage, fetchOlder, fetchNewer]);

  const runMessageAction = (
    event: KeyboardEvent<HTMLDivElement>,
    element: HTMLElement
  ) => {
    const messageId = element.dataset.messageId;
    const message = messageId ? channel?.messages.get(messageId) : undefined;
    if (!message || message.editing) return false;

    if (
      event.key === "ContextMenu" ||
      (event.shiftKey && event.key === "F10")
    ) {
      const rect = element.getBoundingClientRect();
      openContextMenu(
        new MouseEvent("contextmenu", {
          clientX: rect.left + 48,
          clientY: rect.top + rect.height / 2
        }),
        { type: "message", message }
      );
      return true;
    }

    if (message.isEphemeral) return false;

    if (event.key === "+" || event.code === "NumpadAdd") {
      if (!message.canReact) return false;
      app.requestReactionPicker(message.id);
      return true;
    }

    switch (event.code) {
      case "KeyR":
        app.setReplyingTo(message);
        app.announcer.announce(
          t("announce.replyingTo", {
            name: message.author?.displayName ?? ""
          })
        );
        return true;
      case "KeyE":
        if (!message.isMine) return false;
        message.setEditing(true);
        return true;
      case "KeyB": {
        const wasBookmarked = app.bookmarks.has(message.id);
        void app.bookmarks.toggle(message.id).then(() => {
          const isBookmarked = app.bookmarks.has(message.id);
          if (isBookmarked === wasBookmarked) return;
          app.announcer.announce(
            t(isBookmarked ? "announce.bookmarked" : "announce.bookmarkRemoved")
          );
        });
        return true;
      }
      case "KeyP":
        if (!message.canPin) return false;
        void message
          .togglePinned()
          .then(() =>
            app.announcer.announce(
              t(message.pinned ? "announce.pinned" : "announce.unpinned")
            )
          );
        return true;
      default:
        return false;
    }
  };

  const focusMessage = (element: HTMLElement | undefined) => {
    if (!element) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "nearest" });
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = event.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable
    )
      return;

    const messageElements = Array.from(
      ref.current?.querySelectorAll<HTMLElement>("[data-message-id]") ?? []
    ).sort(
      (first, second) =>
        second.getBoundingClientRect().top - first.getBoundingClientRect().top
    );
    if (messageElements.length === 0) return;

    const focusedMessage = target.closest<HTMLElement>("[data-message-id]");
    const currentIndex = focusedMessage
      ? messageElements.indexOf(focusedMessage)
      : -1;
    const newestIndex = 0;
    const oldestIndex = messageElements.length - 1;

    if (focusedMessage) {
      if (event.shiftKey && event.key === "Delete") {
        const messageId = focusedMessage.dataset.messageId;
        const message = messageId
          ? channel?.messages.get(messageId)
          : undefined;
        if (!message?.canDelete) return;

        event.preventDefault();
        focusMessage(
          messageElements[currentIndex + 1] ?? messageElements[currentIndex - 1]
        );
        void message
          .delete()
          .then(() => app.announcer.announce(t("announce.deleted")));
        return;
      }

      if (runMessageAction(event, focusedMessage)) {
        event.preventDefault();
        return;
      }
    }

    let nextIndex: number;

    switch (event.key) {
      case "ArrowUp":
        nextIndex =
          currentIndex === -1
            ? newestIndex
            : Math.min(currentIndex + 1, oldestIndex);
        break;
      case "ArrowDown":
        nextIndex =
          currentIndex === -1
            ? newestIndex
            : Math.max(currentIndex - 1, newestIndex);
        break;
      case "Home":
        nextIndex = oldestIndex;
        break;
      case "End":
        nextIndex = newestIndex;
        break;
      default:
        return;
    }

    event.preventDefault();
    focusMessage(messageElements[nextIndex]);
  };

  return (
    <MessageAreaWidthContext.Provider
      value={(width ?? 0) - MESSAGE_AREA_PADDING}
    >
      <Stack
        direction="column"
        flex="1 1 auto"
        ref={ref}
        onKeyDown={handleListKeyDown}
        tabIndex={0}
        role="region"
        aria-label={t("messageList.label", {
          name: channel?.space
            ? markdownToPlainText(channel.name)
            : (channel?.name ?? "")
        })}
        css={{
          position: "relative",
          minHeight: 0,
          outline: "none",
          "& [data-viewport-type='element']::before": {
            content: '""',
            flex: "1 0 0"
          },
          "& [data-message-id]": { outline: "none" },
          "& [data-message-id]:focus-visible": {
            boxShadow: `inset 0 0 0 2px ${theme.colors.primary}`,
            borderRadius: 6
          },
          "&:focus-visible": {
            boxShadow: `inset 0 0 0 2px ${theme.colors.primary}`
          }
        }}
      >
        <Virtuoso
          key={viewKey}
          ref={virtuosoRef}
          scrollerRef={(element) => {
            scrollerRef.current =
              element instanceof HTMLElement ? element : null;
          }}
          style={{ flex: 1 }}
          data={rows}
          firstItemIndex={firstItemIndex}
          initialTopMostItemIndex={initialLocation}
          computeItemKey={(_, row) => row.key}
          alignToBottom
          atBottomThreshold={50}
          atBottomStateChange={handleAtBottomChange}
          isScrolling={handleScrollingChange}
          startReached={fetchOlder}
          endReached={fetchNewer}
          context={{
            channel,
            isDM,
            isGroupDM: isGroupDM ?? false,
            canReadHistory,
            hasMore: hasOlder && !messages?.isShortPage,
            isLoading: isWaiting,
            loadingLabel: t("loading")
          }}
          components={{ Header: MessageListHeader, Footer: MessageListFooter }}
          itemContent={(_, row) => (
            <MessageListRow
              rowKey={row.key}
              message={row.message}
              isGroupStart={row.isGroupStart}
              showDateSeparator={row.showDateSeparator}
              blockedCount={row.blockedCount}
              isBlockedExpanded={row.isBlockedExpanded}
              onToggleBlocked={toggleBlocked}
            />
          )}
        />
        {hasNewer && (
          <Tooltip content={t("message.scrollToLatestA11y")}>
            <IconButton
              variant="soft"
              aria-label={t("message.scrollToLatestA11y")}
              onClick={() => messages?.jumpToPresent()}
              css={{
                position: "absolute",
                right: theme.spacing(6),
                bottom: theme.spacing(4),
                zIndex: 1
              }}
            >
              <ArrowDownIcon weight="bold" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </MessageAreaWidthContext.Provider>
  );
});
