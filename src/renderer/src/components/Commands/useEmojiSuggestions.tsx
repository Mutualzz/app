import { ComponentEmoji } from "@components/MessageComponents/ComponentEmoji";
import { type RecentEmoji, useRecentEmojis } from "@hooks/useRecentEmojis";
import { useAppStore } from "@hooks/useStores";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import {
  ALL_EMOJIS,
  findEmojiByUnified,
  type PickerEmoji,
  searchEmojis
} from "@utils/emojis/emojiPickerData";
import { getEmoji } from "@utils/emojis/emojis";
import { canUseCustomEmoji } from "@utils/index";
import { MAX_SUGGESTIONS, type OptionSuggestion } from "./useOptionSuggestions";

const toStandardSuggestion = ({
  shortName
}: PickerEmoji): OptionSuggestion[] => {
  const character = getEmoji(shortName)?.emoji;
  return character
    ? [
        {
          id: character,
          value: character,
          label: `:${shortName}:`,
          icon: <ComponentEmoji emoji={{ name: character }} />
        }
      ]
    : [];
};

const toCustomSuggestion = ({ id, name }: Expression): OptionSuggestion => ({
  id,
  value: id,
  label: `:${name}:`,
  icon: <ComponentEmoji emoji={{ id, name }} />
});

export const useEmojiSuggestions = (
  isEnabled: boolean,
  text: string,
  channel: Channel | null | undefined
): OptionSuggestion[] => {
  const app = useAppStore();
  const { recents } = useRecentEmojis();
  if (!isEnabled || !app.account) return [];

  const accountId = app.account.id;
  const search = text.trim().toLowerCase().replaceAll(":", "");
  const customEmojis = app.expressions.emojis.filter((emoji) =>
    canUseCustomEmoji(accountId, emoji, channel?.space?.members.me, channel)
  );

  const listRecent = ({ type, id, unified }: RecentEmoji) => {
    if (type === "custom") {
      const emoji = customEmojis.find((entry) => entry.id === id);
      return emoji ? toCustomSuggestion(emoji) : [];
    }
    const found = unified ? findEmojiByUnified(unified) : null;
    return found ? toStandardSuggestion(found.emoji) : [];
  };

  const suggestions = search
    ? [
        ...customEmojis
          .filter(({ name }) => name.toLowerCase().includes(search))
          .map(toCustomSuggestion),
        ...searchEmojis(search).flatMap(toStandardSuggestion)
      ]
    : [
        ...recents.flatMap(listRecent),
        ...customEmojis.map(toCustomSuggestion),
        ...ALL_EMOJIS.slice(0, MAX_SUGGESTIONS).flatMap(toStandardSuggestion)
      ];

  return [
    ...new Map(
      suggestions.map((suggestion) => [suggestion.id, suggestion] as const)
    ).values()
  ].slice(0, MAX_SUGGESTIONS);
};
