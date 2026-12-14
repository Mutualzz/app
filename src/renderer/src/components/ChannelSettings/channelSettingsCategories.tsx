import type { SettingsCategoryDefinition } from "@components/Settings/Settings.types";
import { getVisibleSettingsCategories } from "@components/Settings/Settings.utils";
import type { PermissionFlag } from "@mutualzz/bitfield";
import { ChannelType } from "@mutualzz/types";
import {
  ChatsTeardropIcon,
  GearSixIcon,
  PaintBrushIcon,
  PaperPlaneTiltIcon
} from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";

interface ChannelSettingsContext {
  space: Space;
  channel: Channel;
}

const has = (
  { space, channel }: ChannelSettingsContext,
  permission: PermissionFlag
) => !!space.members.me?.hasAnyPermission([permission], channel);

const definitions: SettingsCategoryDefinition<ChannelSettingsContext>[] = [
  {
    id: "channel",
    pages: [
      {
        id: "overview",
        titleKey: "space:channels.pages.overview",
        icon: <PaintBrushIcon weight="fill" />,
        isVisible: (context) => has(context, "ManageChannels")
      },
      {
        id: "forum",
        titleKey: "space:channels.pages.forum",
        icon: <ChatsTeardropIcon weight="fill" />,
        isVisible: (context) =>
          context.channel.isForum && has(context, "ManageChannels")
      },
      {
        id: "permissions",
        titleKey: "space:channels.pages.permissions",
        icon: <GearSixIcon weight="fill" />,
        fullWidth: true,
        isVisible: (context) => has(context, "ManageRoles")
      },
      {
        id: "invites",
        titleKey: "space:channels.pages.invites",
        icon: <PaperPlaneTiltIcon weight="fill" />,
        isVisible: (context) =>
          context.channel.type !== ChannelType.Category &&
          has(context, "CreateInvites")
      }
    ]
  }
];

export const getChannelSettingsCategories = (space: Space, channel: Channel) =>
  getVisibleSettingsCategories(definitions, { space, channel });
