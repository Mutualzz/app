import { FeedSidebar } from "@components/Feed/FeedSidebar";
import { Paper } from "@components/Paper";
import { SpacesSidebar } from "@components/Space/SpacesSidebar";
import { UserBar } from "@components/User/UserBar";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { motion } from "motion/react";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated/feed")({
  component: observer(RouteComponent)
});

const ResizeBar = motion.create("div");

const MIN_WIDTH = 320;
const MAX_WIDTH = 480;

function RouteComponent() {
  const app = useAppStore();
  const { theme } = useTheme();

  useEffect(() => {
    if (app.mode !== "feed") app.setMode("feed");

    return () => {
      if (app.mode === "feed") app.resetMode();
    };
  }, []);

  return (
    <Stack width="100%" height="100%" direction="row">
      <Paper
        surfaceRole="chrome"
        variant="plain"
        elevation={app.settings?.preferEmbossed ? 1 : 0}
        position="relative"
        width={app.feedSidebarWidth}
        minWidth={MIN_WIDTH}
        maxWidth={MAX_WIDTH}
        direction="column"
        flexShrink={0}
        height="100%"
      >
        <Stack flex={1} minHeight={0} direction="row" minWidth={0}>
          <SpacesSidebar />
          <Paper
            surfaceRole="chrome"
            position="relative"
            flex={1}
            minWidth={0}
            borderTopLeftRadius="0.75rem"
            borderBottom="0 !important"
            elevation={0}
          >
            <FeedSidebar />
            <ResizeBar
              onPointerDown={(event) => {
                const startX = event.clientX;
                const startWidth = app.feedSidebarWidth;

                event.currentTarget.setPointerCapture(event.pointerId);

                const onMove = (moveEvent: PointerEvent) => {
                  app.setFeedSidebarWidth(
                    startWidth + (moveEvent.clientX - startX)
                  );
                };

                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                };

                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              style={{
                width: 2,
                marginLeft: -1,
                marginRight: -1,
                cursor: "col-resize",
                flexShrink: 0,
                touchAction: "none",
                userSelect: "none",
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                backgroundColor: app.settings?.preferEmbossed
                  ? dynamicElevation(theme.colors.surface, 4)
                  : "transparent"
              }}
              whileHover={{
                backgroundColor: app.settings?.preferEmbossed
                  ? dynamicElevation(theme.colors.surface, 6)
                  : dynamicElevation(theme.colors.surface, 2)
              }}
            />
          </Paper>
        </Stack>
        <UserBar />
      </Paper>
      <Paper
        borderLeft="0 !important"
        borderRight="0 !important"
        borderBottom="0 !important"
        elevation={app.settings?.preferEmbossed ? 3 : 0}
        flex={1}
        minWidth={0}
        height="100%"
      >
        <Outlet />
      </Paper>
    </Stack>
  );
}
