import { ChannelList } from "@components/Channel/ChannelList";
import { SpaceLockdownGuard } from "@components/Space/SpaceLockdownGuard";
import { SpaceLockdownOverlay } from "@components/Space/SpaceLockdownOverlay";
import { SpacesSidebar } from "@components/Space/SpacesSidebar";
import { UserBar } from "@components/User/UserBar";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import {
  createFileRoute,
  Outlet,
  useNavigate,
  useParams
} from "@tanstack/react-router";
import { PanelResizeBar } from "@components/PanelResizeBar";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { NsfwLockedNotice } from "@components/NsfwLockedNotice";
import { useSpaceOnboardingGate } from "@components/SpaceOnboarding/useSpaceOnboarding";

export const Route = createFileRoute("/_authenticated/spaces")({
  component: observer(RouteComponent)
});

const MIN_WIDTH = 240;
const MAX_WIDTH = 480;

function RouteComponent() {
  const app = useAppStore();
  const navigate = useNavigate();
  const params = useParams({
    from: "/_authenticated/spaces/$spaceId",
    shouldThrow: false
  });
  const activeSpace = app.spaces.active;
  const isSpaceLockedDown = activeSpace?.isInLockdown ?? false;
  const isSpaceNsfwLocked = activeSpace?.isNsfwLocked ?? false;
  const { show: isOnboarding } = useSpaceOnboardingGate(activeSpace);

  useEffect(() => {
    if (app.mode !== "spaces") app.setMode("spaces");

    return () => {
      if (app.mode === "spaces") app.resetMode();
    };
  }, [app]);

  useEffect(() => {
    if (params?.spaceId) return;
    if (!app.isGatewayReady) return;

    const space = app.spaces.setPreferredActive();
    if (!space) return;

    navigate({
      to: "/spaces/$spaceId",
      params: { spaceId: space.id },
      replace: true
    });
  }, [params?.spaceId, app.isGatewayReady, app.spaces, navigate]);

  return (
    <Stack width="100%" height="100%" direction="row">
      {isOnboarding ? (
        <Paper
          surfaceRole="chrome"
          variant="plain"
          elevation={app.settings?.preferEmbossed ? 1 : 0}
          direction="column"
          flexShrink={0}
          height="100%"
        >
          <SpacesSidebar />
        </Paper>
      ) : (
        <Paper
          surfaceRole="chrome"
          variant="plain"
          elevation={app.settings?.preferEmbossed ? 1 : 0}
          position="relative"
          width={app.channelListWidth}
          minWidth={MIN_WIDTH}
          maxWidth={MAX_WIDTH}
          direction="column"
          flexShrink={0}
          height="100%"
        >
          <Stack flex={1} minHeight={0} direction="row">
            <SpacesSidebar />
            <Stack
              position="relative"
              flex={1}
              minWidth={0}
              height="100%"
              direction="row"
            >
              {isSpaceNsfwLocked ? <Stack flex={1} /> : <ChannelList />}
              <PanelResizeBar
                edge="right"
                width={app.channelListWidth}
                onResize={(width) => app.setChannelListWidth(width)}
                onReset={() => app.resetChannelListWidth()}
                disabled={isSpaceLockedDown}
              />
              {activeSpace && (
                <SpaceLockdownOverlay space={activeSpace} showMessage={false} />
              )}
            </Stack>
          </Stack>

          <UserBar />
        </Paper>
      )}

      <Stack height="100%" width="100%" minWidth={0} position="relative">
        {isSpaceNsfwLocked ? <NsfwLockedNotice kind="space" /> : <Outlet />}
        {activeSpace && <SpaceLockdownOverlay space={activeSpace} />}
      </Stack>
      <SpaceLockdownGuard />
    </Stack>
  );
}
