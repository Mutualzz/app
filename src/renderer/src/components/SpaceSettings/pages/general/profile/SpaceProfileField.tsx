import { Stack, Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  description?: ReactNode;
  count?: { value: number; max: number };
  headerAction?: ReactNode;
  children: ReactNode;
}

export const SpaceProfileField = ({
  label,
  description,
  count,
  headerAction,
  children
}: Props) => (
  <Stack direction="column" spacing={1.5}>
    <Stack direction="column" spacing={0.5}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Stack direction="row" alignItems="baseline" spacing={1} flex={1}>
          <Typography level="body-md" fontWeight="bold">
            {label}
          </Typography>
          {count && count.value > 0 && (
            <Typography level="body-xs" textColor="muted">
              {count.value}/{count.max}
            </Typography>
          )}
        </Stack>
        {headerAction}
      </Stack>
      {description && (
        <Typography level="body-sm" textColor="muted">
          {description}
        </Typography>
      )}
    </Stack>
    {children}
  </Stack>
);
