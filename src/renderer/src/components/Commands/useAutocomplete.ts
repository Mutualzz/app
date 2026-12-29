import { useAppStore } from "@hooks/useStores";
import type {
  APIApplicationCommandOption,
  SentOptionValue
} from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  hasAutocomplete,
  type OptionDraft,
  readOption
} from "./commandOptions";
import type { PickedCommand } from "./pickedCommand";
import {
  type OptionSuggestion,
  toChoiceSuggestion
} from "./useOptionSuggestions";

const TYPING_PAUSE_MS = 300;
const CHOICES_CACHE_MS = 10_000;

interface Input {
  channel: Channel | null | undefined;
  picked: PickedCommand;
  option: APIApplicationCommandOption | undefined;
  text: string;
  drafts: Record<string, OptionDraft>;
}

export const useAutocomplete = ({
  channel,
  picked: { command, subcommand, options },
  option,
  text,
  drafts
}: Input) => {
  const app = useAppStore();
  const isEnabled = !!channel && !!option && hasAutocomplete(option);
  const optionName = isEnabled ? option.name : null;

  const [asked, setAsked] = useState({ optionName, text });
  const isTyping = asked.optionName === optionName && asked.text !== text;

  useEffect(() => {
    if (!isTyping) {
      setAsked({ optionName, text });
      return;
    }
    const timer = setTimeout(
      () => setAsked({ optionName, text }),
      TYPING_PAUSE_MS
    );
    return () => clearTimeout(timer);
  }, [isTyping, optionName, text]);

  const askedText = isTyping ? asked.text : text;
  const otherOptions = options.flatMap((other) => {
    const { value } = readOption(other, drafts[other.name]);
    return other.name === optionName ||
      value === undefined ||
      [value].flat().some((picked) => picked instanceof File)
      ? []
      : { name: other.name, value: value as SentOptionValue };
  });

  const { data, isFetching, isError } = useQuery({
    queryKey: [
      "command-choices",
      channel?.id,
      command.id,
      subcommand,
      optionName,
      askedText,
      otherOptions
    ],
    queryFn: () =>
      app.interactions.requestChoices(channel!.id, {
        commandId: command.id,
        subcommand,
        options: otherOptions,
        focused: { name: optionName!, value: askedText }
      }),
    enabled: isEnabled,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[4] === optionName ? previous : undefined,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: CHOICES_CACHE_MS,
    gcTime: CHOICES_CACHE_MS
  });

  const suggestions: OptionSuggestion[] = isEnabled
    ? (data ?? []).map(toChoiceSuggestion)
    : [];

  return {
    isEnabled,
    suggestions,
    isLoading: isEnabled && (isTyping || isFetching),
    isError: isEnabled && isError
  };
};
