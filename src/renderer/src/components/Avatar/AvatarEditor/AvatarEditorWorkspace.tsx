import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";

export const AvatarToolbarDivider = () => (
  <Divider
    orientation="vertical"
    css={{
      height: 24,
      alignSelf: "center",
      flexShrink: 0,
      marginInline: 6,
      opacity: 0.4
    }}
  />
);

interface Props {
  title: string;
  toolbar?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export const AvatarEditorWorkspace = observer(
  ({ title, toolbar, actions, children }: Props) => {
    const app = useAppStore();
    const embossed = app.settings?.preferEmbossed;

    return (
      <Stack
        direction="column"
        spacing={1}
        flex={1}
        height="100%"
        minHeight={0}
        minWidth={0}
      >
        <Paper
          direction="row"
          alignItems="center"
          flexShrink={0}
          spacing={1}
          px={2}
          py={1}
          minHeight={56}
          borderRadius={12}
          variant="elevation"
          elevation={embossed ? 5 : 1}
          overflowX="auto"
          css={{ WebkitAppRegion: "no-drag" }}
        >
          <Typography
            level="title-md"
            fontWeight={700}
            flexShrink={0}
            whiteSpace="nowrap"
          >
            {title}
          </Typography>
          {toolbar && (
            <>
              <AvatarToolbarDivider />
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                flexShrink={0}
              >
                {toolbar}
              </Stack>
            </>
          )}
          <Stack flex={1} />
          {actions && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              flexShrink={0}
            >
              {actions}
            </Stack>
          )}
        </Paper>
        <Paper
          flex={1}
          minWidth={0}
          minHeight={0}
          borderRadius={12}
          variant="plain"
          elevation={embossed ? 2 : 0}
          boxShadow="none !important"
          overflow="hidden"
        >
          {children}
        </Paper>
      </Stack>
    );
  }
);
