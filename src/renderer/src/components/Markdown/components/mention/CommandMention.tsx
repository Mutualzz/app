import {
  type PickedCommand,
  listPickable
} from "@components/Commands/pickedCommand";
import { useChannelCommands } from "@components/Commands/useChannelCommands";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { APIChannelCommands, Snowflake } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useMarkdownChannelId } from "../../MarkdownRenderer/MarkdownSpace.context";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  name: string;
  commandId: Snowflake;
}

const findCommand = (
  { commands, bots }: APIChannelCommands,
  commandId: Snowflake,
  name: string
): PickedCommand | undefined => {
  const command = commands.find(({ id }) => id === commandId);
  const bot = bots.find(({ id }) => id === command?.applicationId);
  if (!command || !bot) return undefined;

  const subcommand = name.split(" ").slice(1).join(" ");
  return listPickable(command, bot).find(
    (picked) => picked.subcommand.join(" ") === subcommand
  );
};

export const CommandMention = observer(
  ({ name, commandId, attributes, children }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const channelId = useMarkdownChannelId();
    const channel = channelId ? app.channels.get(channelId) : undefined;

    const canUse =
      !attributes && !!channel?.space?.members.me?.canUseBotCommands(channel);
    const { data } = useChannelCommands(channel ?? null, canUse);
    const picked =
      canUse && data ? findCommand(data, commandId, name) : undefined;
    const isUnavailable = !!channel && !attributes && (!canUse || !!data);

    return (
      <LinkPill
        attributes={attributes}
        onOpen={
          picked && channelId
            ? () => app.commands.openInComposer(channelId, picked)
            : undefined
        }
        tooltip={
          picked ? (
            <Stack direction="column" spacing={1}>
              <Stack alignItems="center" spacing={1}>
                <UserAvatar user={picked.bot} size="sm" />
                <Typography level="body-xs" fontWeight="bold">
                  {picked.bot.globalName ?? picked.bot.username}
                </Typography>
              </Stack>
              <Typography level="body-xs">{picked.description}</Typography>
            </Stack>
          ) : isUnavailable ? (
            t("commands.unavailable")
          ) : undefined
        }
        content={
          <Typography
            lineHeight={1}
            textColor={isUnavailable && !picked ? "secondary" : undefined}
          >
            /{picked?.label ?? name}
          </Typography>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
