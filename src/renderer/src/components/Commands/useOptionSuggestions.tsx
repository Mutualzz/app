import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { RoleIcon } from "@components/Role/RoleIcon";
import { ComponentEmoji } from "@components/MessageComponents/ComponentEmoji";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  type APIApplicationCommandChoice,
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  type InteractionOptionValue
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import { UploadSimpleIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getDescription, getName, listNames } from "./commandNames";
import { getMaxValues, isListOption, type PickedValue } from "./commandOptions";

export interface OptionSuggestion {
  id: string;
  label: string;
  value?: InteractionOptionValue;
  searchText?: string;
  detail?: string;
  icon?: ReactNode;
  color?: ColorLike;
}

export const MAX_SUGGESTIONS = 25;

export const toChoiceSuggestion = (
  choice: APIApplicationCommandChoice
): OptionSuggestion => ({
  id: String(choice.value),
  value: choice.value,
  label: getName(choice),
  searchText: listNames(choice).join(" "),
  detail: getDescription(choice),
  icon: choice.emoji && <ComponentEmoji emoji={choice.emoji} />
});

export const toMemberOption = (member: SpaceMember): OptionSuggestion[] => {
  if (!member.user) return [];
  const label = member.displayName ?? member.user.displayName;
  return [
    {
      id: member.userId,
      value: member.userId,
      label,
      searchText: `${label} ${member.user.displayName} ${member.user.username}`,
      detail: member.user.username,
      icon: <UserAvatar user={member.user} member={member} size="sm" />
    }
  ];
};

export const toUserOption = (user: User): OptionSuggestion => ({
  id: user.id,
  value: user.id,
  label: user.displayName,
  searchText: `${user.displayName} ${user.username}`,
  detail: user.username,
  icon: <UserAvatar user={user} size="sm" />
});

export const listPeople = ({
  space,
  dmRecipientsList
}: Channel): OptionSuggestion[] =>
  space
    ? [...space.members.all.values()].flatMap(toMemberOption)
    : dmRecipientsList.map(toUserOption);

const isListedByDefault = (channel: Channel) => channel.canRedirect;

export const listChannels = (
  space: Space,
  isListed: (channel: Channel) => boolean = isListedByDefault
): OptionSuggestion[] =>
  space.channels
    .filter(
      (channel) =>
        isListed(channel) && !!space.members.me?.canViewChannel(channel)
    )
    .map((channel: Channel) => ({
      id: channel.id,
      value: channel.id,
      label: markdownToPlainText(channel.name),
      detail: markdownToPlainText(channel.parent?.name),
      icon: <ChannelEntityIcon channel={channel} />
    }));

export const listRoles = (space: Space): OptionSuggestion[] =>
  (space.roles?.all ?? []).map((role) => ({
    id: role.id,
    value: role.id,
    label: `@${markdownToPlainText(role.name).replace(/^@/, "")}`,
    color: role.color as ColorLike,
    icon: <RoleIcon role={role} respectSetting={false} withTooltip={false} />
  }));

export const toSearch = (text: string) =>
  text.trim().toLowerCase().replace(/^[@#]/, "");

export const matchesSearch = (
  { label, searchText }: OptionSuggestion,
  search: string
) => (searchText ?? label).toLowerCase().includes(search);

export const useOptionSuggestions = (
  option: APIApplicationCommandOption | undefined,
  text: string,
  channel: Channel | null | undefined,
  picked: PickedValue[] = []
): OptionSuggestion[] => {
  const { t } = useTranslation("chat");
  const space = channel?.space;
  const search = toSearch(text);
  const listsMembers =
    option?.type === ApplicationCommandOptionType.User ||
    option?.type === ApplicationCommandOptionType.Mentionable;

  useEffect(() => {
    if (listsMembers && search) space?.members.search(search);
  }, [listsMembers, search, space]);

  const listAll = (): OptionSuggestion[] => {
    if (!option) return [];

    switch (option.type) {
      case ApplicationCommandOptionType.Boolean:
        return [
          { id: "true", value: true, label: t("commands.true") },
          { id: "false", value: false, label: t("commands.false") }
        ];
      case ApplicationCommandOptionType.User:
        return channel ? listPeople(channel) : [];
      case ApplicationCommandOptionType.Channel:
        return space
          ? listChannels(
              space,
              option.channelTypes &&
                (({ type }) => !!option.channelTypes?.includes(type))
            )
          : [];
      case ApplicationCommandOptionType.Role:
        return space ? listRoles(space) : [];
      case ApplicationCommandOptionType.Mentionable:
        return [
          ...(space ? listRoles(space) : []),
          ...(channel ? listPeople(channel) : [])
        ];
      default:
        return ("choices" in option ? (option.choices ?? []) : []).map(
          toChoiceSuggestion
        );
    }
  };

  if (option?.type === ApplicationCommandOptionType.File)
    return [
      {
        id: "choose-file",
        label: isListOption(option)
          ? t("components.chooseFiles", { number: getMaxValues(option) })
          : t("commands.chooseFile"),
        detail: t("commands.fileHint"),
        icon: <UploadSimpleIcon weight="bold" size={16} />
      }
    ];

  return listAll()
    .filter(
      (suggestion) =>
        matchesSearch(suggestion, search) &&
        !picked.some(({ value }) => value === suggestion.value)
    )
    .slice(0, MAX_SUGGESTIONS);
};
