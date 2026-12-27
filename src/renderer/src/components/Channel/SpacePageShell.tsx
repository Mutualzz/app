import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { resolveWallpaperDivider } from "@mutualzz/ui-core";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

export const SpacePageShell = observer(({ icon, title, children }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();

  return (
    <Stack
      direction="column"
      flex="1 1 auto"
      overflow="hidden"
      height="100%"
      minWidth={0}
    >
      <Paper
        elevation={app.settings?.preferEmbossed ? 5 : 0}
        p={2.5}
        height="100%"
        borderLeft="0 !important"
        borderRight="0 !important"
        borderTop="0 !important"
        maxHeight="2.95rem"
        direction="row"
        boxShadow="0 !important"
        alignItems="center"
        spacing={2}
        css={
          theme.backgroundImageUrl
            ? {
                background: "transparent",
                borderBottom: `1px solid ${resolveWallpaperDivider(theme)}`
              }
            : undefined
        }
      >
        <IconSlot size={16}>{icon}</IconSlot>
        <Typography level="label-sm" weight="bold" textColor="secondary">
          {title}
        </Typography>
      </Paper>
      <Paper
        surfaceRole={theme.backgroundImageUrl ? "content" : undefined}
        elevation={0}
        direction="column"
        flex="1 1 auto"
        overflow="auto"
        minHeight={0}
        borderLeft="0 !important"
        borderRight="0 !important"
        borderBottom="0 !important"
        borderRadius={0}
      >
        {children}
      </Paper>
    </Stack>
  );
});
