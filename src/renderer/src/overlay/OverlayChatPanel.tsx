import type { ColorLike } from "@mutualzz/ui-core";
import { Avatar, Input, Paper, Stack, Typography } from "@mutualzz/ui-web";
import { useEffect, useRef, useState } from "react";
import { OverlayMarkdown } from "./OverlayMarkdown";
import type {
  OverlayAction,
  OverlayChatMessage,
  OverlayChatSnapshot
} from "./types";

const GROUP_WINDOW_MS = 7 * 60 * 1000;
const MAX_MESSAGE_LENGTH = 2000;

function startsGroup(
  message: OverlayChatMessage,
  previous: OverlayChatMessage | undefined
) {
  return (
    !previous ||
    previous.authorId !== message.authorId ||
    message.createdAt - previous.createdAt > GROUP_WINDOW_MS
  );
}

function OverlayChatMessageRow({
  message,
  showHeader,
  chat
}: {
  message: OverlayChatMessage;
  showHeader: boolean;
  chat: OverlayChatSnapshot;
}) {
  return (
    <Stack
      direction="row"
      spacing={1.75}
      alignItems="flex-start"
      pt={showHeader ? 1.5 : 0}
    >
      <Stack width={28} flexShrink={0}>
        {showHeader && (
          <Avatar src={message.avatarUrl ?? undefined} size={28} />
        )}
      </Stack>
      <Stack direction="column" flex={1} minWidth={0}>
        {showHeader && (
          <Stack direction="row" alignItems="baseline" spacing={1}>
            <Typography
              level="label-sm"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
              textColor={(message.authorColor ?? undefined) as ColorLike}
            >
              {message.authorName}
            </Typography>
            <Typography level="label-xs" textColor="muted" flexShrink={0}>
              {message.time}
            </Typography>
          </Stack>
        )}
        <Typography level="body-sm" display="block">
          <OverlayMarkdown
            html={message.html}
            lookups={chat.lookups}
            locale={chat.locale}
          />
        </Typography>
      </Stack>
    </Stack>
  );
}

export function OverlayChatPanel({
  chat,
  interactive,
  onAction
}: {
  chat: OverlayChatSnapshot;
  interactive: boolean;
  onAction: (action: OverlayAction) => void;
}) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const lastMessageId = chat.messages.at(-1)?.id;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastMessageId, chat.channelId]);

  useEffect(() => setDraft(""), [chat.channelId]);

  const send = () => {
    const content = draft.trim();
    if (!chat.channelId || !content || content.length >= MAX_MESSAGE_LENGTH)
      return;
    onAction({ type: "sendMessage", channelId: chat.channelId, content });
    setDraft("");
  };

  return (
    <Paper
      variant="outlined"
      elevation={2}
      width="22rem"
      borderRadius={8}
      p={1.5}
      direction="column"
      spacing={1}
    >
      {chat.channelName && (
        <Typography level="label-xs" textColor="secondary" px={1}>
          {chat.channelName}
        </Typography>
      )}
      <Stack
        ref={listRef}
        direction="column"
        px={1}
        css={{ maxHeight: "18rem", overflowY: "auto" }}
      >
        {chat.messages.map((message, index) => (
          <OverlayChatMessageRow
            key={message.id}
            message={message}
            showHeader={startsGroup(message, chat.messages[index - 1])}
            chat={chat}
          />
        ))}
      </Stack>
      {interactive && chat.canSend && (
        <Input
          size="sm"
          value={draft}
          placeholder={chat.placeholder}
          maxLength={MAX_MESSAGE_LENGTH - 1}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            send();
          }}
        />
      )}
    </Paper>
  );
}
