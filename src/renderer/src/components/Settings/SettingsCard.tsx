import { Paper } from "@components/Paper";
import { type PaperProps, Stack, Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props extends Omit<PaperProps, "title"> {
  title?: ReactNode;
  description?: ReactNode;
}

export const SettingsCard = ({
  title,
  description,
  children,
  ...props
}: Props) => (
  <Paper
    variant="outlined"
    direction="column"
    borderRadius={12}
    py={3}
    px={4}
    spacing={2}
    {...props}
  >
    {(title || description) && (
      <Stack direction="column" spacing={0.5}>
        {title && (
          <Typography level="body-md" fontWeight="bold">
            {title}
          </Typography>
        )}
        {description && (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        )}
      </Stack>
    )}
    {children}
  </Paper>
);
