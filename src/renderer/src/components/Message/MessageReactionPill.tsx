import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { Tooltip } from "@components/Tooltip";
import type { APIMessageReaction, APIUser } from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Skeleton, Typography } from "@mutualzz/ui-web";
import { type Message } from "@stores/objects/Message";
import { getEmoji } from "@utils/emojis/emojis";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const REACTION_TOOLTIP_USER_LIMIT = 3;

const TooltipBody = styled("span")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(3),
  maxWidth: 260
}));

const TooltipText = styled("span")({
  minWidth: 0,
  overflowWrap: "anywhere"
});

interface Props {
  message: Message;
  reaction: APIMessageReaction;
}

const ReactionPill = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: theme.spacing(1.5),
    height: 28,
    padding: `0 ${theme.spacing(2)}`,
    borderRadius: 8,
    border: `1px solid ${
      active
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: active
      ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
      : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",

    "&:hover": {
      background: active
        ? formatColor(theme.colors.primary, { alpha: 28, format: "hexa" })
        : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" })
    }
  })
);

export const MessageReactionPill = observer(({ message, reaction }: Props) => {
  const { t, i18n } = useTranslation("chat");
  const [users, setUsers] = useState<APIUser[] | null>(null);
  const [loadedCount, setLoadedCount] = useState<number | null>(null);

  const loadUsers = async (open: boolean) => {
    if (!open || loadedCount === reaction.count) return;

    setLoadedCount(reaction.count);

    try {
      setUsers(
        await message.fetchReactionUsers(
          reaction.emoji,
          REACTION_TOOLTIP_USER_LIMIT
        )
      );
    } catch {
      setLoadedCount(null);
    }
  };

  const names = (users ?? []).map(
    (user) =>
      message.space?.members.peek(user.id)?.displayName ??
      (user.globalName || user.username)
  );
  const remaining = reaction.count - names.length;
  const emojiShortcode =
    reaction.emoji.type === "unicode"
      ? getEmoji(reaction.emoji.value)?.shortcodes?.[0]
      : reaction.emoji.expression.name;
  const emojiLabel = emojiShortcode
    ? `:${emojiShortcode}:`
    : reaction.emoji.type === "unicode"
      ? reaction.emoji.value
      : "";

  const tooltipText =
    remaining > 0
      ? t("message.reactedByMore", {
          names: names.join(", "),
          count: remaining,
          emoji: emojiLabel
        })
      : t("message.reactedBy", {
          names: new Intl.ListFormat(i18n.language, {
            type: "conjunction"
          }).format(names),
          emoji: emojiLabel
        });

  return (
    <Tooltip
      title={
        <TooltipBody>
          <MessageReactionEmoji emoji={reaction.emoji} size={40} />
          {users === null ? (
            <Skeleton lines={2} width={160} />
          ) : (
            <TooltipText>{tooltipText}</TooltipText>
          )}
        </TooltipBody>
      }
      typographyProps={{ level: "body-sm" }}
      placement="top"
      onHover={loadUsers}
    >
      <ReactionPill
        active={reaction.me}
        onClick={() => void message.toggleReaction(reaction.emoji)}
        aria-label={t("a11y.toggleReaction", { value: reaction.count })}
      >
        <MessageReactionEmoji emoji={reaction.emoji} />
        <Typography
          level="body-xs"
          textColor={reaction.me ? "primary" : "muted"}
        >
          {reaction.count}
        </Typography>
      </ReactionPill>
    </Tooltip>
  );
});
