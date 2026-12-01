import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { type ReactNode, useState } from "react";

interface Props {
  leading: ReactNode;
  primary: string;
  primaryDecorator?: ReactNode;
  secondary: string;
  onClick: () => void;
}

export const StaffLookupRow = ({
  leading,
  primary,
  primaryDecorator,
  secondary,
  onClick
}: Props) => {
  const app = useAppStore();
  const [hover, setHover] = useState(false);

  return (
    <Paper
      role="button"
      tabIndex={0}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onClick();
      }}
      p={1.5}
      borderRadius={10}
      variant="elevation"
      elevation={hover ? (app.settings?.preferEmbossed ? 3 : 1) : 0}
      boxShadow="none !important"
      css={{ cursor: "pointer", transition: "all 0.15s ease" }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}>
        {leading}
        <Stack direction="column" spacing={0.1} minWidth={0}>
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            minWidth={0}
          >
            <Typography
              fontWeight={600}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {primary}
            </Typography>
            {primaryDecorator}
          </Stack>
          <Typography level="body-xs" textColor="muted">
            {secondary}
          </Typography>
        </Stack>
      </Stack>
    </Paper>
  );
};
