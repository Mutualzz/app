import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { PlusCircleIcon } from "@phosphor-icons/react";

export const DashedAddButton = ({
  label,
  disabled,
  onClick
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) => {
  const { theme } = useTheme();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      css={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: theme.spacing(1),
        padding: theme.spacing(2.5),
        width: "100%",
        borderRadius: 8,
        border: `1px dashed ${formatColor(theme.colors.neutral, { alpha: 30, format: "hexa" })}`,
        background: "transparent",
        color: theme.colors.primary,
        font: "inherit",
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        "&:hover:not(:disabled)": {
          background: formatColor(theme.colors.neutral, {
            alpha: 8,
            format: "hexa"
          })
        }
      }}
    >
      <PlusCircleIcon size={20} weight="fill" />
      {label}
    </button>
  );
};
