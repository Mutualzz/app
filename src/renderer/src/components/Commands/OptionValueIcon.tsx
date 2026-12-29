import { ComponentEmoji } from "@components/MessageComponents/ComponentEmoji";
import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType
} from "@mutualzz/types";
import { Box } from "@mutualzz/ui-web";
import { PaperclipIcon } from "@phosphor-icons/react";
import type { OptionDraft } from "./commandOptions";

interface Props {
  option: APIApplicationCommandOption;
  draft: OptionDraft | undefined;
}

export const OptionValueIcon = ({ option, draft }: Props) => {
  if (draft?.value === undefined) return null;
  if (draft.value instanceof File)
    return (
      <Box display="flex" alignItems="center" ml={1.5} flexShrink={0}>
        <PaperclipIcon size={14} />
      </Box>
    );
  const value = String(draft.value);

  if (option.type === ApplicationCommandOptionType.Color)
    return (
      <Box
        aria-hidden
        ml={1.5}
        width={14}
        height={14}
        flexShrink={0}
        borderRadius={4}
        css={{ alignSelf: "center", background: value }}
      />
    );

  if (option.type === ApplicationCommandOptionType.Emoji)
    return (
      <Box display="flex" alignItems="center" ml={1.5} flexShrink={0}>
        <ComponentEmoji
          emoji={
            /^\d+$/.test(value) ? { id: value, name: "" } : { name: value }
          }
          size={16}
        />
      </Box>
    );

  return null;
};
