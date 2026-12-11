import { Stack, Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

export const StaffStatusField = ({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) => (
  <Stack direction="column" gap={0.5} flex={1} minWidth={0}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </Stack>
);
