import { CreateThreadModal } from "@components/Thread/CreateThreadModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { Message } from "@stores/objects/Message";
import { openThread } from "@utils/threads";
import { useTranslation } from "react-i18next";

export const useMessageThreadAction = (message: Message) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");

  const channel = message.channelId
    ? app.channels.get(message.channelId)
    : undefined;
  if (!channel?.isTextChannel || !channel.spaceId) return null;

  const existingId =
    app.channels.threadForStarterMessage(message.id)?.id ??
    message.threadSummary?.id;
  if (existingId)
    return {
      label: t("threads.open"),
      run: () => void openThread(app, existingId)
    };

  if (!channel.space?.members.me?.canCreateThread(channel)) return null;
  return {
    label: t("threads.create"),
    run: () =>
      openModal(
        `create-thread-${message.id}`,
        <CreateThreadModal parent={channel} starterMessage={message} />
      )
  };
};
