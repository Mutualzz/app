import type { OverwriteState } from "@mutualzz/client";
import { useTheme } from "@mutualzz/ui-web";
import { CheckIcon, MinusIcon, XIcon } from "@phosphor-icons/react";
import type { JSX } from "react";

interface Props {
  state: OverwriteState;
  active: boolean;
  label?: string;
  disabled?: boolean;
  onClick: () => void;
}

const STATE_ICONS: Record<OverwriteState, JSX.Element> = {
  allow: <CheckIcon weight="bold" size={13} />,
  deny: <XIcon weight="bold" size={13} />,
  neutral: <MinusIcon weight="bold" size={13} />
};

export const PermissionStateButton = ({
  state,
  active,
  label,
  disabled,
  onClick
}: Props) => {
  const { theme } = useTheme();

  const stateColors: Record<OverwriteState, string> = {
    allow: theme.colors.success,
    deny: theme.colors.danger,
    neutral: theme.typography.colors.muted
  };
  const stateColor = stateColors[state];

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      css={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        boxSizing: "border-box",
        margin: 0,
        padding: 0,
        width: 26,
        height: 26,
        borderRadius: 6,
        cursor: "pointer",
        border: `2px solid ${active ? stateColor : `${stateColor}44`}`,
        background: active ? `${stateColor}22` : "transparent",
        color: active ? stateColor : `${stateColor}66`,
        transition: "border 0.12s, background 0.12s, color 0.12s",
        "&:hover:not(:disabled)": {
          border: `2px solid ${stateColor}`,
          background: `${stateColor}22`,
          color: stateColor
        },
        "&:disabled": { cursor: "not-allowed", opacity: 0.5 }
      }}
    >
      {STATE_ICONS[state]}
    </button>
  );
};
