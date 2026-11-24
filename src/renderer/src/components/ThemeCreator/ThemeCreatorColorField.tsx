import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import type { ColorLike } from "@mutualzz/ui-core";
import { Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { WarningIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

interface Props {
  label: string;
  hint?: ReactNode;
  value: ColorLike;
  allowGradient?: boolean;
  warning?: string | null;
  onChange: (color: ColorLike) => void;
}

export const ThemeCreatorColorField = ({
  label,
  hint,
  value,
  allowGradient,
  warning,
  onChange
}: Props) => {
  const { theme } = useTheme();

  return (
    <ProfileInspectorField label={label} hint={hint}>
      <Input
        type="color"
        size="sm"
        fullWidth
        showRandom
        textColor="primary"
        value={value}
        allowGradient={allowGradient}
        onChange={onChange}
      />
      {warning && (
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <WarningIcon
            size={14}
            weight="fill"
            color={String(theme.colors.warning)}
          />
          <Typography level="body-xs" textColor={theme.colors.warning}>
            {warning}
          </Typography>
        </Stack>
      )}
    </ProfileInspectorField>
  );
};
