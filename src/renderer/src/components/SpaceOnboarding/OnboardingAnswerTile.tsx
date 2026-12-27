import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

const TileButton = styled("button")<{ selected: boolean; dashed: boolean }>(
  ({ theme, selected, dashed }) => ({
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(2),
    width: "100%",
    minHeight: 56,
    padding: `${theme.spacing(2)} ${theme.spacing(2.5)}`,
    borderRadius: 8,
    border: `1px ${dashed ? "dashed" : "solid"} ${
      selected
        ? theme.colors.primary
        : dashed
          ? formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
          : "transparent"
    }`,
    background: dashed
      ? "transparent"
      : formatColor(theme.colors.neutral, { alpha: 6, format: "hexa" }),
    color: dashed
      ? theme.typography.colors.secondary
      : theme.typography.colors.primary,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",
    "&:hover:not(:disabled)": {
      background: formatColor(theme.colors.neutral, {
        alpha: 12,
        format: "hexa"
      })
    },
    "&:disabled": {
      cursor: "not-allowed",
      opacity: 0.6
    }
  })
);

const CheckBadge = styled("span")(({ theme }) => ({
  position: "absolute",
  top: `calc(${theme.spacing(1)} * -1)`,
  right: `calc(${theme.spacing(1)} * -1)`,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: theme.spacing(0.25),
  borderRadius: 999,
  background: theme.colors.primary,
  color: "var(--mz-on-primary)"
}));

interface Props {
  title: ReactNode;
  description?: ReactNode;
  emojiId?: string | null;
  emojiUnicode?: string | null;
  icon?: ReactNode;
  selected?: boolean;
  dashed?: boolean;
  disabled?: boolean;
  role?: "checkbox" | "radio";
  onClick: () => void;
}

export const OnboardingAnswerTile = ({
  title,
  description,
  emojiId,
  emojiUnicode,
  icon,
  selected = false,
  dashed = false,
  disabled,
  role,
  onClick
}: Props) => (
  <TileButton
    type="button"
    role={role}
    aria-checked={role ? selected : undefined}
    selected={selected}
    dashed={dashed}
    disabled={disabled}
    onClick={onClick}
  >
    {icon ??
      ((emojiId || emojiUnicode) && (
        <ForumTagEmoji
          emojiId={emojiId ?? null}
          emojiName={emojiUnicode ?? null}
          size={24}
        />
      ))}
    <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
      <Typography
        level="body-sm"
        fontWeight={600}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        {title}
      </Typography>
      {description && (
        <Typography
          level="body-xs"
          textColor="muted"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {description}
        </Typography>
      )}
    </Stack>
    {selected && (
      <CheckBadge>
        <CheckIcon weight="bold" size={12} />
      </CheckBadge>
    )}
  </TileButton>
);

export const OnboardingAnswerGrid = ({
  children,
  columns
}: {
  children: ReactNode;
  columns?: number;
}) => {
  const { theme } = useTheme();
  return (
    <div
      css={{
        display: "grid",
        gridTemplateColumns: columns
          ? `repeat(${columns}, minmax(0, 1fr))`
          : "repeat(auto-fill, minmax(220px, 1fr))",
        gap: theme.spacing(1.5)
      }}
    >
      {children}
    </div>
  );
};
