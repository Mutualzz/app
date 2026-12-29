import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import type { Snowflake } from "@mutualzz/types";
import { Popover } from "@mutualzz/ui-web";
import { SmileyIcon } from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import { type PickerEmoji } from "@utils/emojis/emojiPickerData";
import { type SkinTone } from "@utils/emojis/emojiSprite";
import { getEmoji } from "@utils/emojis/emojis";
import { type ReactElement, useState } from "react";

const SKIN_MODIFIERS: Record<string, string> = {
  "1F3FB": "\u{1F3FB}",
  "1F3FC": "\u{1F3FC}",
  "1F3FD": "\u{1F3FD}",
  "1F3FE": "\u{1F3FE}",
  "1F3FF": "\u{1F3FF}"
};

export interface ForumEmojiValue {
  emojiId: Snowflake | null;
  emojiName: string | null;
}

interface Props {
  spaceId?: Snowflake;
  customEmojiFilter?: (emoji: Expression) => boolean;
  value: ForumEmojiValue | null;
  label: string;
  trigger?: ReactElement;
  onChange: (value: ForumEmojiValue) => void;
}

export const ForumEmojiPicker = ({
  spaceId,
  customEmojiFilter,
  value,
  label,
  trigger,
  onChange
}: Props) => {
  const [activeTab, setActiveTab] = useState<"emoji" | "gifs" | "stickers">(
    "emoji"
  );
  const [open, setOpen] = useState(false);
  const hasValue = !!value?.emojiId || !!value?.emojiName;

  const handleSelectEmoji = (pickerEmoji: PickerEmoji, skinTone: SkinTone) => {
    const emoji = getEmoji(pickerEmoji.shortName);
    if (!emoji) return;
    const modifier = skinTone ? SKIN_MODIFIERS[skinTone] : undefined;
    const variant = modifier
      ? emoji.skins?.find((skin) => skin.emoji.includes(modifier))
      : undefined;
    onChange({ emojiId: null, emojiName: (variant ?? emoji).emoji });
    setOpen(false);
  };

  const handleSelectCustomEmoji = (emoji: Expression) => {
    onChange({ emojiId: emoji.id, emojiName: null });
    setOpen(false);
  };

  return (
    <Popover
      isOpen={open}
      onOpenChange={setOpen}
      trigger={
        trigger ?? (
          <Tooltip content={label}>
            <IconButton
              variant="plain"
              color={hasValue ? "primary" : undefined}
              aria-label={label}
            >
              {hasValue ? (
                <ForumTagEmoji
                  emojiId={value?.emojiId ?? null}
                  emojiName={value?.emojiName ?? null}
                  size={20}
                />
              ) : (
                <SmileyIcon weight="fill" />
              )}
            </IconButton>
          </Tooltip>
        )
      }
      placement={trigger ? undefined : "left"}
    >
      <EmojiPicker
        onSelectEmoji={handleSelectEmoji}
        onSelectCustomEmoji={handleSelectCustomEmoji}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        customEmojiFilter={
          customEmojiFilter ??
          ((emoji) => !!spaceId && emoji.spaceId === spaceId)
        }
        disableGif
        disableStickers
      />
    </Popover>
  );
};
