import { ChannelName } from "@components/Channel/ChannelName";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { CaretRightIcon, ChatCircleIcon } from "@phosphor-icons/react";
import { ChannelIcon } from "@renderer/components/Channel/ChannelIcon";
import { useMenu } from "@renderer/contexts/ContextMenu.context";
import { useAppStore } from "@renderer/hooks/useStores";
import { openChannelMessage } from "@renderer/utils/openChannelMessage";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  channelId: Snowflake;
  messageId?: Snowflake;
  isDM?: boolean;
}

export const ChannelLink = observer(
  ({ channelId, messageId, isDM = false, attributes, children }: Props) => {
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const navigate = useNavigate();
    const { openContextMenu } = useMenu();

    const channel = app.channels.get(channelId);
    const isDMMessage =
      !!messageId && !!channel && (channel.isDM || channel.isGroupDM);
    const canView =
      isDMMessage ||
      (!!channel?.canRedirect &&
        (channel.space?.members.me?.canViewChannel(channel) ?? false));
    const visibleChannel = canView ? channel : null;
    const isClosedDM = isDM && !channel;
    const isAvailable = !!visibleChannel || isClosedDM;

    const openChannelMenu = (event: MouseEvent) => {
      if (!visibleChannel?.space) return;
      openContextMenu(event, {
        type: "channel",
        space: visibleChannel.space,
        channel: visibleChannel
      });
    };

    return (
      <LinkPill
        attributes={attributes}
        onOpen={
          isAvailable
            ? () =>
                openChannelMessage(app, navigate, channelId, messageId, isDM)
            : undefined
        }
        onContextMenu={openChannelMenu}
        content={
          <>
            {visibleChannel && (
              <ChannelIcon type={visibleChannel.type} size={14} />
            )}
            <Typography
              lineHeight={1}
              textColor={isAvailable ? undefined : "secondary"}
            >
              {(visibleChannel?.space ? (
                <ChannelName
                  name={visibleChannel.name}
                  spaceId={visibleChannel.spaceId}
                />
              ) : null) ??
                visibleChannel?.searchableName ??
                (isDM
                  ? tCommon("notifications.directMessage")
                  : t("mentions.channelNoAccess"))}
            </Typography>
            {isAvailable && messageId && (
              <>
                <CaretRightIcon size={10} />
                <ChatCircleIcon weight="fill" size={14} />
              </>
            )}
          </>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
