import { ContextItem } from "@components/ContextItem";
import { ContextSubmenu } from "@components/ContextSubmenu";
import { UserAvatar } from "@components/User/UserAvatar";
import { useMenu } from "@contexts/ContextMenu.context";
import type {
  APIApplicationCommand,
  APIUser,
  ApplicationCommandType
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CommandCooldown } from "./CommandCooldown";
import { getName } from "./commandNames";
import { useChannelCommands } from "./useChannelCommands";
import { useCommandCooldown } from "./useCommandCooldown";
import { useRunCommand } from "./useRunCommand";

interface ItemProps {
  channel: Channel;
  command: APIApplicationCommand;
  bot: APIUser;
  targetId: string;
}

const BotCommandItem = observer(
  ({ channel, command, bot, targetId }: ItemProps) => {
    const { clearMenu } = useMenu();
    const runCommand = useRunCommand();
    const cooldownSeconds = useCommandCooldown(channel, command);

    return (
      <ContextItem
        disabled={cooldownSeconds > 0}
        startDecorator={<UserAvatar user={bot} size={24} />}
        endDecorator={
          cooldownSeconds > 0 && <CommandCooldown seconds={cooldownSeconds} />
        }
        onClick={() => {
          runCommand(channel, {
            command,
            bot,
            fullName: command.name,
            label: getName(command),
            subcommand: [],
            options: [],
            targetId
          });
          clearMenu();
        }}
      >
        <Stack
          direction="column"
          spacing={0.25}
          alignItems="flex-start"
          minWidth={0}
          maxWidth="14rem"
        >
          <Typography
            level="body-sm"
            fontWeight={600}
            maxWidth="100%"
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
            lineHeight={1.25}
          >
            {getName(command)}
          </Typography>
          <Typography
            level="body-xs"
            textColor="muted"
            maxWidth="100%"
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
            lineHeight={1.25}
          >
            {bot.globalName ?? bot.username}
          </Typography>
        </Stack>
      </ContextItem>
    );
  }
);

interface Props {
  channel: Channel | null | undefined;
  type: ApplicationCommandType.User | ApplicationCommandType.Message;
  targetId: string;
  arrow: ReactNode;
}

export const BotCommandsSubmenu = observer(
  ({ channel, type, targetId, arrow }: Props) => {
    const { t } = useTranslation("chat");
    const canUse = !!channel?.space?.members.me?.canUseBotCommands(channel);
    const { data } = useChannelCommands(channel ?? null, canUse);

    const items = (data?.commands ?? []).flatMap((command) => {
      const bot = data?.bots.find(({ id }) => id === command.applicationId);
      return bot && command.type === type ? [{ command, bot }] : [];
    });
    if (!channel || !canUse || items.length === 0) return null;

    return (
      <ContextSubmenu
        arrow={arrow}
        label={t("contextMenu.apps")}
        style={{ maxHeight: "15rem", overflowY: "auto" }}
      >
        {items.map(({ command, bot }) => (
          <BotCommandItem
            key={command.id}
            channel={channel}
            command={command}
            bot={bot}
            targetId={targetId}
          />
        ))}
      </ContextSubmenu>
    );
  }
);
