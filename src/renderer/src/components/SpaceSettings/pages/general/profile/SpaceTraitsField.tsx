import { IconButton } from "@components/IconButton";
import { EmojiSlotButton } from "@components/Profile/editor/ProfileTypingEmojisPanel";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceTrait, APITypingEmoji } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  SPACE_TRAIT_LIMIT,
  SPACE_TRAIT_MAX_LENGTH
} from "@mutualzz/validators";
import { XIcon } from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { canPickTypingEmoji } from "@utils/typingEmojis";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceProfileField } from "./SpaceProfileField";

export const duplicateTraitTexts = (traits: APISpaceTrait[]) => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const trait of traits) {
    const key = trait.text.trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return duplicates;
};

interface TraitSlotProps {
  text: string;
  emoji: APITypingEmoji | null;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  emojiLabel: string;
  removeLabel?: string;
  emojiFilter: (expression: Expression) => boolean;
  onTextChange: (text: string) => void;
  onEmojiChange: (emoji: APITypingEmoji | null) => void;
  onCommit?: () => void;
  onRemove?: () => void;
}

const TraitSlot = ({
  text,
  emoji,
  placeholder,
  invalid,
  disabled,
  emojiLabel,
  removeLabel,
  emojiFilter,
  onTextChange,
  onEmojiChange,
  onCommit,
  onRemove
}: TraitSlotProps) => {
  const { theme } = useTheme();
  const borderColor = invalid
    ? theme.colors.danger
    : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" });

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.5}
      height={40}
      pl={0.5}
      pr={onRemove ? 0.5 : 2}
      borderRadius={9999}
      css={{
        border: `1px solid ${borderColor}`,
        backgroundColor: formatColor(theme.colors.neutral, {
          alpha: 4,
          format: "hexa"
        }),
        transition: "border-color 120ms ease",
        "&:focus-within": {
          borderColor: invalid ? theme.colors.danger : theme.colors.primary
        }
      }}
    >
      <EmojiSlotButton
        slot={emoji}
        label={emojiLabel}
        emojiFilter={emojiFilter}
        onPick={onEmojiChange}
        variant="plain"
        buttonSize="2rem"
        placement="bottom"
      />
      <Input
        variant="plain"
        size="sm"
        value={text}
        placeholder={placeholder}
        maxLength={SPACE_TRAIT_MAX_LENGTH}
        disabled={disabled}
        onChange={(event) => onTextChange(event.target.value)}
        onBlur={onCommit}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onCommit?.();
        }}
        css={{ flex: 1, minWidth: 0, backgroundColor: "transparent" }}
      />
      {onRemove && removeLabel && (
        <Tooltip content={removeLabel}>
          <IconButton
            size="sm"
            variant="plain"
            color="neutral"
            aria-label={removeLabel}
            onClick={onRemove}
            disabled={disabled}
            css={{ borderRadius: 9999 }}
          >
            <XIcon size={12} weight="bold" />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
};

interface Props {
  space: Space;
  traits: APISpaceTrait[];
  onChange: (traits: APISpaceTrait[]) => void;
  disabled?: boolean;
}

export const SpaceTraitsField = observer(
  ({ space, traits, onChange, disabled }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const { theme } = useTheme();
    const [newText, setNewText] = useState("");
    const [newEmoji, setNewEmoji] = useState<APITypingEmoji | null>(null);

    const joinedSpaceIds = app.spaces.all.map((joinedSpace) => joinedSpace.id);
    const emojiFilter = (expression: Expression) =>
      canPickTypingEmoji(
        app.account?.id ?? "",
        expression,
        space.id,
        space.members.me,
        joinedSpaceIds
      );

    const duplicates = duplicateTraitTexts(
      newText.trim() ? [...traits, { text: newText, emoji: newEmoji }] : traits
    );
    const isDuplicate = (text: string) =>
      duplicates.has(text.trim().toLowerCase());

    const updateTrait = (index: number, patch: Partial<APISpaceTrait>) => {
      const next = [...traits];
      next[index] = { ...next[index], ...patch };
      onChange(next);
    };

    const dropIfEmpty = (index: number) => {
      if (traits[index]?.text.trim()) return;
      onChange(traits.filter((_, i) => i !== index));
    };

    const commitNewTrait = () => {
      const text = newText.trim();
      if (!text || isDuplicate(text) || traits.length >= SPACE_TRAIT_LIMIT)
        return;
      onChange([...traits, { text, emoji: newEmoji }]);
      setNewText("");
      setNewEmoji(null);
    };

    return (
      <SpaceProfileField
        label={t("profile.traits")}
        description={t("profile.traitsHint")}
        count={{ value: traits.length, max: SPACE_TRAIT_LIMIT }}
      >
        <Stack
          css={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: theme.spacing(1.5)
          }}
        >
          {traits.map((trait, index) => (
            <TraitSlot
              key={index}
              text={trait.text}
              emoji={trait.emoji}
              invalid={isDuplicate(trait.text)}
              disabled={disabled}
              emojiLabel={t("profile.traitEmoji")}
              removeLabel={t("profile.removeTrait", { text: trait.text })}
              emojiFilter={emojiFilter}
              onTextChange={(text) => updateTrait(index, { text })}
              onEmojiChange={(emoji) => updateTrait(index, { emoji })}
              onCommit={() => dropIfEmpty(index)}
              onRemove={() => onChange(traits.filter((_, i) => i !== index))}
            />
          ))}
          {traits.length < SPACE_TRAIT_LIMIT && (
            <TraitSlot
              text={newText}
              emoji={newEmoji}
              placeholder={t("profile.traitPlaceholder")}
              invalid={isDuplicate(newText)}
              disabled={disabled}
              emojiLabel={t("profile.traitEmoji")}
              emojiFilter={emojiFilter}
              onTextChange={setNewText}
              onEmojiChange={setNewEmoji}
              onCommit={commitNewTrait}
            />
          )}
        </Stack>
        {duplicates.size > 0 && (
          <Typography level="body-xs" color="danger" variant="plain">
            {t("profile.traitDuplicate")}
          </Typography>
        )}
      </SpaceProfileField>
    );
  }
);
