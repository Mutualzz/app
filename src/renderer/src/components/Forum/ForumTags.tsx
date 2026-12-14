import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { useAppStore } from "@hooks/useStores";
import type { APIForumTag, Snowflake } from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ShieldCheckIcon } from "@phosphor-icons/react";
import { forumEmojiToReaction } from "@utils/forums";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const TagPill = styled("button")<{ selected?: boolean; interactive?: boolean }>(
  ({ theme, selected, interactive }) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: theme.spacing(1),
    height: 24,
    padding: `0 ${theme.spacing(2)}`,
    borderRadius: 999,
    border: `1px solid ${
      selected
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: selected
      ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
      : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
    color: theme.typography.colors.primary,
    cursor: interactive ? "pointer" : "default",
    font: "inherit",
    flexShrink: 0,
    transition: "background 120ms ease, border-color 120ms ease",

    ...(interactive && {
      "&:hover": {
        background: selected
          ? formatColor(theme.colors.primary, { alpha: 28, format: "hexa" })
          : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" })
      }
    }),

    "&:disabled": {
      opacity: 0.5,
      cursor: "not-allowed"
    }
  })
);

interface TagEmojiProps {
  emojiId: Snowflake | null;
  emojiName: string | null;
  size?: number;
}

export const ForumTagEmoji = observer(
  ({ emojiId, emojiName, size = 14 }: TagEmojiProps) => {
    const app = useAppStore();
    const emoji = forumEmojiToReaction(app, emojiId, emojiName);
    if (!emoji) return null;
    return <MessageReactionEmoji emoji={emoji} size={size} />;
  }
);

interface TagPillProps {
  tag: APIForumTag;
  selected?: boolean;
  disabled?: boolean;
  onToggle?: () => void;
}

export const ForumTagPill = ({
  tag,
  selected,
  disabled,
  onToggle
}: TagPillProps) => {
  const { t } = useTranslation("chat");
  return (
    <TagPill
      type="button"
      selected={selected}
      interactive={!!onToggle}
      disabled={disabled}
      aria-pressed={onToggle ? !!selected : undefined}
      tabIndex={onToggle ? 0 : -1}
      onClick={(event) => {
        if (!onToggle) return;
        event.stopPropagation();
        onToggle();
      }}
    >
      <ForumTagEmoji emojiId={tag.emojiId} emojiName={tag.emojiName} />
      <Typography level="body-xs" weight={500} whiteSpace="nowrap">
        {tag.name}
      </Typography>
      {tag.moderated && onToggle && (
        <ShieldCheckIcon
          weight="fill"
          size={12}
          aria-label={t("forum.moderatedTag")}
        />
      )}
    </TagPill>
  );
};

interface AppliedTagsProps {
  tags: APIForumTag[];
  appliedTagIds: Snowflake[];
}

export const ForumAppliedTags = ({ tags, appliedTagIds }: AppliedTagsProps) => {
  const applied = tags.filter((tag) => appliedTagIds.includes(tag.id));
  if (applied.length === 0) return null;
  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" minWidth={0}>
      {applied.map((tag) => (
        <ForumTagPill key={tag.id} tag={tag} />
      ))}
    </Stack>
  );
};

interface TagPickerProps {
  tags: APIForumTag[];
  value: Snowflake[];
  onChange: (value: Snowflake[]) => void;
  canUseModerated: boolean;
  initialValue?: Snowflake[];
  max?: number;
}

export const ForumTagPicker = ({
  tags,
  value,
  onChange,
  canUseModerated,
  initialValue = [],
  max = 5
}: TagPickerProps) => (
  <Stack direction="row" spacing={1} flexWrap="wrap">
    {tags.map((tag) => {
      const selected = value.includes(tag.id);
      const lockedModerated =
        tag.moderated && !canUseModerated && !initialValue.includes(tag.id);
      const removalLocked =
        tag.moderated && !canUseModerated && initialValue.includes(tag.id);
      if (lockedModerated) return null;
      return (
        <ForumTagPill
          key={tag.id}
          tag={tag}
          selected={selected}
          disabled={removalLocked || (!selected && value.length >= max)}
          onToggle={() =>
            onChange(
              selected
                ? value.filter((tagId) => tagId !== tag.id)
                : [...value, tag.id]
            )
          }
        />
      );
    })}
  </Stack>
);
