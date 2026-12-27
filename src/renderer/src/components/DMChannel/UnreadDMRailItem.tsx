import { DMGroupAvatar } from "@components/DMChannel/DMGroupAvatar";
import {
  SIDEBAR_RAIL_ITEM_SIZE,
  SidebarRailSlot
} from "@components/Navigation/SidebarRail";
import { SidebarPill } from "@components/SidebarPill";
import { Tooltip } from "@components/Tooltip";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { UserAvatar } from "@components/User/UserAvatar";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Avatar, Stack, useTheme } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { type MouseEvent, useState } from "react";
import { useTranslation } from "react-i18next";

export const UnreadDMRailItem = observer(
  ({ channel }: { channel: Channel }) => {
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { theme } = useTheme();
    const { openContextMenu } = useMenu();
    const navigate = useNavigate();
    const [isHovered, setIsHovered] = useState(false);

    const isDirect = channel.type === ChannelType.DM;
    const recipient = channel.dmRecipient;
    const mentionCount =
      app.readStates.get(channel.id)?.displayMentionCount ?? 0;
    const title =
      channel.searchableName ??
      (isDirect ? t("deletedUser") : tCommon("notifications.groupDmChannel"));

    const openChannel = () =>
      navigate({ to: "/@me/$channelId", params: { channelId: channel.id } });

    const handleContextMenu = (event: MouseEvent) => {
      if (!isDirect) {
        openContextMenu(event, { type: "group-dm", channel });
        return;
      }
      if (recipient)
        openContextMenu(event, {
          type: "user",
          user: recipient,
          insideDMs: true
        });
    };

    return (
      <Tooltip content={title} placement="right">
        <SidebarRailSlot
          role="button"
          tabIndex={0}
          aria-label={title}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onClick={openChannel}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            openChannel();
          }}
          onContextMenu={handleContextMenu}
          pill={<SidebarPill type={isHovered ? "hover" : "unread"} />}
          css={{ cursor: "pointer" }}
        >
          {isDirect ? (
            <UserAvatar
              user={recipient}
              size={SIDEBAR_RAIL_ITEM_SIZE}
              disableContextMenu
            />
          ) : channel.iconUrl ? (
            <Avatar
              src={channel.iconUrl}
              size={SIDEBAR_RAIL_ITEM_SIZE}
              shape={channel.flags.has("RoundedIcon") ? "circle" : "square"}
            />
          ) : (
            <DMGroupAvatar
              users={channel.dmRecipientsList}
              size={SIDEBAR_RAIL_ITEM_SIZE}
            />
          )}
          <Stack
            position="absolute"
            css={{
              top: -2,
              right: -2,
              zIndex: 5,
              borderRadius: 9999,
              border: `2px solid ${theme.colors.background}`,
              pointerEvents: "none"
            }}
          >
            <UnreadIndicator mentionCount={mentionCount} unread />
          </Stack>
        </SidebarRailSlot>
      </Tooltip>
    );
  }
);
