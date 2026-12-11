import { typographyColorVar } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { LifebuoyIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

interface Props {
  label: string;
  children?: ReactNode;
}

export const TicketPlaceholder = ({ label, children }: Props) => (
  <Stack
    direction="column"
    flex={1}
    alignItems="center"
    justifyContent="center"
    gap={3.5}
    p={6}
  >
    <LifebuoyIcon
      size={44}
      weight="duotone"
      color={typographyColorVar("muted")}
      aria-hidden
    />
    <Typography level="body-md" textColor="muted" textAlign="center">
      {label}
    </Typography>
    {children}
  </Stack>
);
