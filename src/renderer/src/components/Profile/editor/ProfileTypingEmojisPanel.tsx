import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { TypingTrio } from "@components/TypingTrio";
import { useAppStore } from "@hooks/useStores";
import {
  TYPING_EMOJI_ANIMATIONS,
  type APITypingEmoji,
  type APITypingEmojis,
  type TypingEmojiAnimation
} from "@mutualzz/types";
import { Button, Popover, Stack, useTheme } from "@mutualzz/ui-web";
import { SmileyIcon } from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import { type PickerEmoji } from "@utils/emojis/emojiPickerData";
import { type SkinTone } from "@utils/emojis/emojiSprite";
import { getEmoji } from "@utils/emojis/emojis";
import { canPickTypingEmoji, typingEmojiSource } from "@utils/typingEmojis";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const SKIN_TONE_MODIFIERS: Record<string, string> = {
  "1F3FB": "\u{1F3FB}",
  "1F3FC": "\u{1F3FC}",
  "1F3FD": "\u{1F3FD}",
  "1F3FE": "\u{1F3FE}",
  "1F3FF": "\u{1F3FF}"
};

const toUnicodeSlot = (
  pickerEmoji: PickerEmoji,
  skinTone: SkinTone
): APITypingEmoji | null => {
  const emoji = getEmoji(pickerEmoji.shortName);
  if (!emoji) return null;

  const modifier = skinTone ? SKIN_TONE_MODIFIERS[skinTone] : null;
  const skinVariant = modifier
    ? emoji.skins?.find((skin) => skin.emoji.includes(modifier))
    : undefined;

  return { type: "unicode", value: (skinVariant ?? emoji).emoji };
};

const toExpressionSlot = (expression: Expression): APITypingEmoji => ({
  type: "expression",
  id: expression.id,
  name: expression.name,
  animated: expression.animated,
  assetHash: expression.assetHash,
  spaceId: expression.spaceId ?? null
});

interface EmojiSlotButtonProps {
  slot: APITypingEmoji | null;
  label: string;
  emojiFilter: (expression: Expression) => boolean;
  onPick: (slot: APITypingEmoji) => void;
  variant?: "outlined" | "plain";
  buttonSize?: string;
  placement?: "left" | "right" | "top" | "bottom";
}

export const EmojiSlotButton = ({
  slot,
  label,
  emojiFilter,
  onPick,
  variant = "outlined",
  buttonSize = "2.5rem",
  placement = "left"
}: EmojiSlotButtonProps) => {
  const [activeTab, setActiveTab] = useState<"emoji" | "gifs" | "stickers">(
    "emoji"
  );
  const source = slot ? typingEmojiSource(slot) : null;

  return (
    <Popover
      trigger={
        <Tooltip content={label}>
          <IconButton
            variant={variant}
            color="neutral"
            aria-label={label}
            css={{ width: buttonSize, height: buttonSize, flexShrink: 0 }}
          >
            {source ? (
              <img
                src={source}
                alt={slot?.type === "expression" ? slot.name : ""}
                draggable={false}
                style={{ width: 22, height: 22, objectFit: "contain" }}
              />
            ) : slot?.type === "unicode" ? (
              <span style={{ fontSize: 20, lineHeight: 1 }}>{slot.value}</span>
            ) : (
              <SmileyIcon weight="fill" size={20} />
            )}
          </IconButton>
        </Tooltip>
      }
      placement={placement}
    >
      <EmojiPicker
        onSelectEmoji={(pickerEmoji, skinTone) => {
          const picked = toUnicodeSlot(pickerEmoji, skinTone);
          if (picked) onPick(picked);
        }}
        onSelectCustomEmoji={(expression) =>
          onPick(toExpressionSlot(expression))
        }
        activeTab={activeTab}
        onTabChange={setActiveTab}
        disableGif
        disableStickers
        customEmojiFilter={emojiFilter}
      />
    </Popover>
  );
};

interface ProfileTypingEmojisPanelProps {
  value: APITypingEmojis | null;
  animation: TypingEmojiAnimation | null;
  spaceId: string | null;
  onChange: (patch: {
    typingEmojis?: APITypingEmojis | null;
    typingEmojiAnimation?: TypingEmojiAnimation | null;
  }) => void;
}

export const ProfileTypingEmojisPanel = observer(
  ({ value, animation, spaceId, onChange }: ProfileTypingEmojisPanelProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("settings");

    const contextMember = spaceId ? app.spaces.get(spaceId)?.members.me : null;
    const joinedSpaceIds = app.spaces.all.map((space) => space.id);
    const emojiFilter = (expression: Expression) =>
      canPickTypingEmoji(
        app.account?.id ?? "",
        expression,
        spaceId,
        contextMember,
        joinedSpaceIds
      );

    const pickSlot = (index: number, slot: APITypingEmoji) => {
      const next: APITypingEmojis = value ? [...value] : [slot, slot, slot];
      next[index] = slot;
      onChange({ typingEmojis: next });
    };

    return (
      <Stack direction="column" spacing={1}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="center"
            borderRadius={9999}
            css={{
              backgroundColor: theme.colors.success,
              padding: `${theme.spacing(1.5)} ${theme.spacing(2.5)}`,
              gap: theme.spacing(value ? 1 : 1.25),
              minHeight: 30
            }}
          >
            <TypingTrio
              emojis={value}
              animation={animation ?? "bounce"}
              emojiSize={18}
              dotSize={6}
              dotColor="#ffffff"
            />
          </Stack>
          {value && (
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              onClick={() =>
                onChange({ typingEmojis: null, typingEmojiAnimation: null })
              }
            >
              {t("profile.inspector.appearance.typingEmojisReset")}
            </Button>
          )}
        </Stack>
        <Stack direction="row" spacing={0.75}>
          {[0, 1, 2].map((index) => (
            <EmojiSlotButton
              key={index}
              slot={value?.[index] ?? null}
              label={t("profile.inspector.appearance.typingEmojisSlot", {
                number: index + 1
              })}
              emojiFilter={emojiFilter}
              onPick={(slot) => pickSlot(index, slot)}
            />
          ))}
        </Stack>
        {value && (
          <Stack direction="row" flexWrap="wrap" spacing={1.5}>
            {TYPING_EMOJI_ANIMATIONS.map((option) => {
              const selected = (animation ?? "bounce") === option;
              return (
                <Button
                  key={option}
                  size="sm"
                  variant={selected ? "solid" : "outlined"}
                  color={selected ? "primary" : "neutral"}
                  aria-pressed={selected}
                  onClick={() => onChange({ typingEmojiAnimation: option })}
                >
                  {t(`profile.inspector.appearance.typingAnimations.${option}`)}
                </Button>
              );
            })}
          </Stack>
        )}
      </Stack>
    );
  }
);
