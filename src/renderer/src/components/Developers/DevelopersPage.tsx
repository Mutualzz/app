import { Paper } from "@components/Paper";
import { SettingsUnsavedBar } from "@components/Settings/SettingsUnsavedBar";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ComponentProps, ReactNode } from "react";

interface Props extends ComponentProps<typeof StaffPanelHeader> {
  children: ReactNode;
}

const PAGE_WIDTH = 800;

export const DevelopersPage = observer(({ children, ...header }: Props) => {
  const app = useAppStore();

  return (
    <Stack
      direction="column"
      flex={1}
      width="100%"
      height="100%"
      minWidth={0}
      minHeight={0}
    >
      <StaffPanelHeader {...header} />
      <Paper
        direction="column"
        flex={1}
        width="100%"
        minHeight={0}
        elevation={app.settings?.preferEmbossed ? 2 : 0}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
        borderBottomRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
      >
        <Stack
          direction="column"
          flex={1}
          minHeight={0}
          overflow="auto"
          px={{ xs: 2, sm: 3 }}
          py={3}
        >
          <Stack
            direction="column"
            flexShrink={0}
            width="100%"
            spacing={4}
            css={{ maxWidth: PAGE_WIDTH }}
          >
            {children}
          </Stack>
        </Stack>
        <SettingsUnsavedBar />
      </Paper>
    </Stack>
  );
});
