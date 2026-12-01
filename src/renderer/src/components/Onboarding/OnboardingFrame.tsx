import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren, ReactNode } from "react";

interface OnboardingFrameProps extends PropsWithChildren {
  header?: ReactNode;
  footer?: ReactNode;
  width?: number;
  scrollable?: boolean;
}

export const OnboardingFrame = observer(
  ({
    header,
    footer,
    width = 640,
    scrollable = true,
    children
  }: OnboardingFrameProps) => {
    const app = useAppStore();

    return (
      <Stack
        direction="column"
        width="100%"
        height="100%"
        alignItems="center"
        justifyContent="center"
        spacing={4}
        p={4}
        css={{ boxSizing: "border-box" }}
      >
        <Paper
          direction="column"
          width="100%"
          maxWidth={width}
          minHeight={0}
          borderRadius={16}
          elevation={app.settings?.preferEmbossed ? 5 : 3}
          overflow="hidden"
        >
          {header && (
            <Stack
              direction="column"
              flexShrink={0}
              px={{ xs: 4, sm: 8 }}
              pt={{ xs: 4, sm: 6 }}
            >
              {header}
            </Stack>
          )}
          <Stack
            direction="column"
            flex={1}
            minHeight={0}
            p={{ xs: 4, sm: 8 }}
            overflow={scrollable ? "hidden auto" : "hidden"}
          >
            {children}
          </Stack>
        </Paper>
        {footer}
      </Stack>
    );
  }
);
