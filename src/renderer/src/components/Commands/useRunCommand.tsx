import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { ApplicationCommandType } from "@mutualzz/types";
import type { CommandRun } from "@stores/Command.store";
import type { Channel } from "@stores/objects/Channel";
import { useTranslation } from "react-i18next";

export const useRunCommand = () => {
  const app = useAppStore();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");

  return (channel: Channel, run: CommandRun, onStart?: () => void) => {
    const start = () => {
      onStart?.();
      void app.commands.run(channel, run);
    };
    const { command, label, bot } = run;
    if (!command.confirm) {
      start();
      return;
    }

    openModal(
      "command-confirm",
      <DeleteConfirm
        title={t("commands.confirmTitle", {
          command:
            command.type === ApplicationCommandType.Slash ? `/${label}` : label
        })}
        description={t("commands.confirmDescription", {
          name: bot.globalName ?? bot.username
        })}
        onConfirm={start}
      />
    );
  };
};
