import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { RoleIcon } from "@components/Role/RoleIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  type InteractionOptionValue
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";

export interface OptionSuggestion {
  id: string;
  label: string;
  value: InteractionOptionValue;
  searchText?: string;
  detail?: string;
  icon?: ReactNode;
  color?: ColorLike;
}

const MAX_SUGGESTIONS = 25;

const listMembers = (space: Space): OptionSuggestion[] =>
  [...space.members.all.values()].flatMap((member) => {
    if (!member.user) return [];
    const label = member.displayName ?? member.user.displayName;
    return {
      id: member.userId,
      value: member.userId,
      label,
      searchText: `${label} ${member.user.displayName} ${member.user.username}`,
      detail: member.user.username,
      icon: <UserAvatar user={member.user} member={member} size="sm" />
    };
  });

const listChannels = (space: Space): OptionSuggestion[] =>
  space.channels
    .filter(
      (channel) =>
        channel.canRedirect && !!space.members.me?.canViewChannel(channel)
    )
    .map((channel: Channel) => ({
      id: channel.id,
      value: channel.id,
      label: markdownToPlainText(channel.name),
      detail: markdownToPlainText(channel.parent?.name),
      icon: <ChannelEntityIcon channel={channel} />
    }));

const listRoles = (space: Space): OptionSuggestion[] =>
  (space.roles?.all ?? []).map((role) => ({
    id: role.id,
    value: role.id,
    label: `@${markdownToPlainText(role.name).replace(/^@/, "")}`,
    color: role.color as ColorLike,
    icon: <RoleIcon role={role} respectSetting={false} withTooltip={false} />
  }));

export const useOptionSuggestions = (
  option: APIApplicationCommandOption | undefined,
  text: string,
  space: Space | null | undefined
): OptionSuggestion[] => {
  const { t } = useTranslation("chat");
  const search = text.trim().toLowerCase().replace(/^[@#]/, "");
  const isUserOption = option?.type === ApplicationCommandOptionType.User;

  useEffect(() => {
    if (isUserOption && search) space?.members.search(search);
  }, [isUserOption, search, space]);

  const listAll = (): OptionSuggestion[] => {
    if (!option) return [];

    switch (option.type) {
      case ApplicationCommandOptionType.Boolean:
        return [
          { id: "true", value: true, label: t("commands.true") },
          { id: "false", value: false, label: t("commands.false") }
        ];
      case ApplicationCommandOptionType.User:
        return space ? listMembers(space) : [];
      case ApplicationCommandOptionType.Channel:
        return space ? listChannels(space) : [];
      case ApplicationCommandOptionType.Role:
        return space ? listRoles(space) : [];
      default:
        return (option.choices ?? []).map((choice) => ({
          id: String(choice.value),
          value: choice.value,
          label: choice.name
        }));
    }
  };

  return listAll()
    .filter(({ label, searchText }) =>
      (searchText ?? label).toLowerCase().includes(search)
    )
    .slice(0, MAX_SUGGESTIONS);
};
