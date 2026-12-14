import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  Button,
  Option,
  Select,
  Stack,
  Switch,
  Typography
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import { useMutation } from "@tanstack/react-query";
import {
  autoArchiveLabelKey,
  errorMessage,
  THREAD_AUTO_ARCHIVE_OPTIONS
} from "@utils/threads";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  parent: Channel;
  starterMessage?: Message;
}

const STARTER_NAME_LENGTH = 40;

const nameFromMessage = (message?: Message) => {
  const text = markdownToPlainText(message?.content ?? "").trim();
  return text.length > STARTER_NAME_LENGTH
    ? `${text.slice(0, STARTER_NAME_LENGTH).trimEnd()}…`
    : text;
};

export const CreateThreadModal = observer(
  ({ parent, starterMessage }: Props) => {
    const app = useAppStore();
    const { closeModal } = useModal();
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const [name, setName] = useState(() => nameFromMessage(starterMessage));
    const [isPrivate, setIsPrivate] = useState(false);
    const [autoArchiveMinutes, setAutoArchiveMinutes] = useState(1440);

    const me = parent.space?.members.me;
    const canCreatePrivate =
      !starterMessage && !!me?.canCreateThread(parent, true);

    const { mutate: create, isPending } = useMutation({
      mutationKey: ["create-thread", parent.id, starterMessage?.id],
      mutationFn: () =>
        app.channels.createThread(parent.id, {
          name: name.trim(),
          private: isPrivate || undefined,
          messageId: starterMessage?.id,
          autoArchiveMinutes
        }),
      onSuccess: (thread) => {
        thread.setThreadJoined(true);
        app.setOpenThreadId(thread.id);
        closeModal();
      },
      onError: (error) => toast.error(errorMessage(error, t("threads.failed")))
    });

    return (
      <Paper
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={2.5}
        width={440}
        maxWidth="100%"
      >
        <Typography level="h5" fontWeight="bold">
          {t("threads.createTitle")}
        </Typography>
        <InputWithLabel
          name="threadName"
          label={t("threads.name")}
          value={name}
          maxLength={100}
          placeholder={t("threads.namePlaceholder")}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && name.trim()) create();
          }}
        />
        <Stack direction="column" spacing={1}>
          <Typography level="body-sm" weight={500}>
            {t("threads.autoArchive")}
          </Typography>
          <Select
            value={autoArchiveMinutes}
            onValueChange={(value) => setAutoArchiveMinutes(Number(value))}
          >
            {THREAD_AUTO_ARCHIVE_OPTIONS.map((minutes) => (
              <Option key={minutes} value={minutes}>
                {t(autoArchiveLabelKey(minutes))}
              </Option>
            ))}
          </Select>
        </Stack>
        {canCreatePrivate && (
          <Stack direction="row" alignItems="center" spacing={2}>
            <Stack direction="column" flex={1} minWidth={0}>
              <Typography level="body-sm" weight={500}>
                {t("threads.private")}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("threads.privateHint")}
              </Typography>
            </Stack>
            <Switch
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
            />
          </Stack>
        )}
        <Stack direction="row" spacing={1.25}>
          <Button
            color="neutral"
            expand
            disabled={isPending}
            onClick={() => closeModal()}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            color="primary"
            expand
            loading={isPending}
            disabled={!name.trim()}
            onClick={() => create()}
          >
            {t("threads.create")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
