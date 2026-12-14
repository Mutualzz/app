import { Paper } from "@components/Paper";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { useAppStore } from "@hooks/useStores";
import { useMenu } from "@contexts/ContextMenu.context";
import { formatColor, resolveWallpaperDivider } from "@mutualzz/ui-core";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ChatsCircleIcon, ChatTeardropTextIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";

interface Props {
  space: Space;
  parent: Channel;
}

const useConnectorStyle = () => {
  const { theme } = useTheme();
  const lineColor = formatColor(theme.typography.colors.muted, {
    alpha: 45,
    format: "hexa"
  }) as string;
  const left = `calc(${theme.spacing(1.5)} + 7px)`;
  return { theme, lineColor, left };
};

const ThreadConnector = observer(({ isLast }: { isLast: boolean }) => {
  const { theme, lineColor, left } = useConnectorStyle();

  return (
    <>
      <div
        css={{
          position: "absolute",
          left,
          top: 0,
          height: "50%",
          width: theme.spacing(1.25),
          borderLeft: `2px solid ${lineColor}`,
          borderBottom: `2px solid ${lineColor}`,
          borderBottomLeftRadius: 8,
          pointerEvents: "none"
        }}
      />
      {!isLast && (
        <div
          css={{
            position: "absolute",
            left,
            top: 0,
            bottom: 0,
            borderLeft: `2px solid ${lineColor}`,
            pointerEvents: "none"
          }}
        />
      )}
    </>
  );
});

const ThreadRow = observer(
  ({ space, parent, thread }: Props & { thread: Channel }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const navigate = useNavigate();
    const { openContextMenu } = useMenu();
    const readState = app.readStates.get(thread.id);
    const isUnread = readState?.isUnread ?? false;
    const mentionCount = readState?.displayMentionCount ?? 0;
    const active = app.channels.activeId === thread.id;
    const openInPanel =
      app.openThreadId === thread.id && app.channels.activeId === parent.id;
    const highlighted = active || openInPanel;
    const ThreadIcon = thread.isForumPost
      ? ChatTeardropTextIcon
      : ChatsCircleIcon;

    return (
      <Paper
        direction="row"
        alignItems="center"
        borderRadius={6}
        px={1.5}
        py={0.75}
        spacing={2}
        variant={active ? "soft" : "plain"}
        surfaceRole={active && theme.backgroundImageUrl ? "card" : undefined}
        color={active ? theme.typography.colors.primary : undefined}
        css={{
          cursor: "pointer",
          "&:hover": active
            ? undefined
            : { backgroundColor: resolveWallpaperDivider(theme) }
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if (active) return;
          app.setOpenThreadId(null);
          navigate({
            to: "/spaces/$spaceId/$channelId",
            params: { spaceId: space.id, channelId: thread.id }
          });
        }}
        onContextMenu={(event) => {
          event.stopPropagation();
          openContextMenu(event, { type: "thread", thread });
        }}
      >
        <IconSlot size={14}>
          <ThreadIcon
            weight={highlighted ? "fill" : "regular"}
            color={
              highlighted || isUnread
                ? theme.typography.colors.primary
                : theme.typography.colors.muted
            }
          />
        </IconSlot>
        <Typography
          level="label-sm"
          textColor={isUnread || highlighted ? "primary" : "secondary"}
          weight={isUnread || highlighted ? 700 : 500}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          css={{ flex: 1, minWidth: 0 }}
        >
          {thread.name}
        </Typography>
        <UnreadIndicator
          mentionCount={mentionCount}
          unread={isUnread && !highlighted}
        />
      </Paper>
    );
  }
);

export const ChannelThreadRows = observer(({ space, parent }: Props) => {
  const app = useAppStore();
  const { theme, lineColor, left } = useConnectorStyle();
  const threads = app.channels.joinedActiveThreadsForParent(parent.id);
  if (threads.length === 0) return null;

  return (
    <Stack direction="column" pt={0.75} css={{ position: "relative" }}>
      <div
        css={{
          position: "absolute",
          left,
          top: 0,
          height: theme.spacing(0.75),
          borderLeft: `2px solid ${lineColor}`,
          pointerEvents: "none"
        }}
      />
      {threads.map((thread, index) => (
        <Stack
          key={thread.id}
          direction="column"
          pl={4}
          py={0.75}
          css={{ position: "relative" }}
        >
          <ThreadConnector isLast={index === threads.length - 1} />
          <ThreadRow space={space} parent={parent} thread={thread} />
        </Stack>
      ))}
    </Stack>
  );
});
