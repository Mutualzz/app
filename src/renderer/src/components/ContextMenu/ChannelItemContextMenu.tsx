import { ContextMenu } from "@components/ContextMenu";
import { SpaceInviteToSpaceModal } from "@components/Space/SpaceInviteToSpaceModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { CategoryDeleteModal } from "../Channel/Category/CategoryDeleteModal";
import { ChannelType } from "@mutualzz/types";
import { generateMenuIDs } from "@contexts/ContextMenu.context";
import { ChannelActionConfirm } from "@components/Modals/ChannelActionConfirm";
import { ContextItem } from "@components/ContextItem";
import { OverlayPinContextItem } from "./OverlayPinContextItem";
import { ChannelFollowItem, ShowAllChannelsItems } from "./ChannelFollowItems";
import { isOverlaySupported } from "@utils/overlay";
import { ContextSubmenu } from "@components/ContextSubmenu";
import {
  ArrowRightIcon,
  GearIcon,
  LinkIcon,
  PaperPlaneTiltIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { isElectron } from "@utils";
import { buildChannelUrl } from "@utils/appUrl";
import { ChannelSettingsModal } from "@components/ChannelSettings/ChannelSettingsModal";
import { ChannelNotificationSettingsMenu } from "@components/Channel/ChannelNotificationSettingsMenu";
import { useTranslation } from "react-i18next";
import { Fragment, type ReactNode } from "react";

interface Props {
  space: Space;
  channel: Channel;
}

export const ChannelItemContextMenu = observer(({ space, channel }: Props) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");

  const canModifyChannel = space.members.me?.hasPermission(
    "ManageChannels",
    channel
  );
  const canOpenSettings = space.members.me?.hasAnyPermission(
    ["ManageChannels", "ManageRoles"],
    channel
  );
  const canInvite = space.members.me?.hasPermission("CreateInvites", channel);

  const isCategory = channel.type === ChannelType.Category;

  const readState = app.readStates.get(channel.id);

  const copyLink = () => {
    const url = buildChannelUrl(space.id, channel.id);
    if (isElectron) window.api.clipboard.write(url);
    else navigator.clipboard.writeText(url);
  };

  const readGroup = readState && (
    <>
      <ContextItem
        onClick={() => readState.ack()}
        disabled={!readState.isUnread}
      >
        {t("contextMenu.markAsRead")}
      </ContextItem>
      <ChannelNotificationSettingsMenu channel={channel} />
    </>
  );

  const followGroup = (
    <>
      <ChannelFollowItem space={space} channel={channel} />
      {isCategory && <ShowAllChannelsItems space={space} />}
    </>
  );

  const manageGroup = ((!isCategory && canInvite) || canOpenSettings) && (
    <>
      {!isCategory && canInvite && (
        <ContextItem
          onClick={() =>
            openModal(
              `invite-to-space-${space.id}`,
              <SpaceInviteToSpaceModal channel={channel} />
            )
          }
          endDecorator={<PaperPlaneTiltIcon weight="fill" />}
        >
          {t("contextMenu.inviteToChannel")}
        </ContextItem>
      )}
      {canOpenSettings && (
        <ContextItem
          onClick={() =>
            openModal(
              `channel-settings-${channel.id}`,
              <ChannelSettingsModal space={space} channel={channel} />
            )
          }
          endDecorator={<GearIcon weight="fill" />}
        >
          {isCategory
            ? t("contextMenu.editCategory")
            : t("contextMenu.editChannel")}
        </ContextItem>
      )}
    </>
  );

  const copyGroup = !isCategory && (
    <ContextSubmenu
      label={t("actions.copy")}
      arrow={<ArrowRightIcon weight="fill" />}
    >
      <ContextItem onClick={copyLink} endDecorator={<LinkIcon weight="fill" />}>
        {t("contextMenu.copyLink")}
      </ContextItem>
    </ContextSubmenu>
  );

  const dangerGroup = canModifyChannel && (
    <ContextItem
      onClick={() =>
        isCategory && channel.hasChildren
          ? openModal(
              `delete-category-${channel.id}`,
              <CategoryDeleteModal channel={channel} />
            )
          : openModal(
              `delete-channel-${channel.id}`,
              <ChannelActionConfirm channel={channel} />
            )
      }
      color="danger"
      endDecorator={<TrashIcon weight="fill" />}
    >
      {isCategory
        ? t("contextMenu.deleteCategory")
        : t("contextMenu.deleteChannel")}
    </ContextItem>
  );

  const overlayGroup = isOverlaySupported &&
    (channel.isTextChannel || channel.isVoiceChannel) && (
      <OverlayPinContextItem channelId={channel.id} />
    );

  const menuGroups: ReactNode[] = [
    readGroup,
    followGroup,
    overlayGroup,
    manageGroup,
    copyGroup,
    dangerGroup
  ].filter(Boolean);

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={generateMenuIDs.channel(space.id, channel.id)}
      key={channel.id}
    >
      {menuGroups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 && <Divider css={{ opacity: 0.5 }} />}
          {group}
        </Fragment>
      ))}
    </ContextMenu>
  );
});
