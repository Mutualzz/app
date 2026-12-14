import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { IconSlot, Stack, Typography } from "@mutualzz/ui-web";
import type { Message } from "@stores/objects/Message";
import { CaretRightIcon, ChatsCircleIcon } from "@phosphor-icons/react";
import { openThread } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  message: Message;
}

export const ThreadChip = observer(({ message }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const liveThread = app.channels.threadForStarterMessage(message.id);
  const summary = message.threadSummary;
  const threadId = liveThread?.id ?? summary?.id;
  if (!threadId) return null;

  const name = liveThread?.name ?? summary?.name ?? "";
  const messageCount =
    liveThread?.thread?.messageCount ?? summary?.messageCount ?? 0;

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 3 : 1}
      borderRadius={8}
      px={2}
      py={1.25}
      mt={0.5}
      mb={0.5}
      direction="row"
      alignItems="center"
      spacing={1.5}
      maxWidth={480}
      role="button"
      tabIndex={0}
      aria-label={t("threads.open")}
      css={{ cursor: "pointer" }}
      onClick={() => void openThread(app, threadId)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          void openThread(app, threadId);
        }
      }}
    >
      <IconSlot size={18}>
        <ChatsCircleIcon weight="fill" />
      </IconSlot>
      <Stack direction="column" flex={1} minWidth={0}>
        <Typography
          level="body-sm"
          weight="bold"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {name}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("threads.messages", { count: messageCount })}
        </Typography>
      </Stack>
      <IconSlot size={16}>
        <CaretRightIcon weight="bold" />
      </IconSlot>
    </Paper>
  );
});
