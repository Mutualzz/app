import { formatColor, styled } from "@mutualzz/ui-core";
import { IconSlot, Radio, Stack, Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

const RadioCardButton = styled("button")<{ selected: boolean }>(
  ({ theme, selected }) => ({
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(2.5),
    width: "100%",
    padding: theme.spacing(2.5),
    borderRadius: 10,
    border: `1px solid ${
      selected
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: selected
      ? formatColor(theme.colors.primary, { alpha: 14, format: "hexa" })
      : "transparent",
    color: theme.typography.colors.primary,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",

    "&:hover:not(:disabled)": {
      background: selected
        ? formatColor(theme.colors.primary, { alpha: 20, format: "hexa" })
        : formatColor(theme.colors.neutral, { alpha: 10, format: "hexa" })
    },

    "&:disabled": {
      cursor: "not-allowed",
      opacity: 0.6
    }
  })
);

interface Props {
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}

export const RadioCard = ({
  selected,
  disabled,
  onSelect,
  icon,
  title,
  description
}: Props) => (
  <RadioCardButton
    type="button"
    role="radio"
    aria-checked={selected}
    selected={selected}
    disabled={disabled}
    onClick={onSelect}
  >
    {icon && <IconSlot size={20}>{icon}</IconSlot>}
    <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
      <Typography level="body-md" weight={600}>
        {title}
      </Typography>
      {description && (
        <Typography level="body-xs" textColor="muted">
          {description}
        </Typography>
      )}
    </Stack>
    <Radio
      variant="outlined"
      color={selected ? "primary" : "neutral"}
      checked={selected}
      tabIndex={-1}
      aria-hidden
      readOnly
    />
  </RadioCardButton>
);
