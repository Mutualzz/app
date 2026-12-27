import { useTrackGuideChannelView } from "@components/SpaceGuide/useSpaceGuide";
import { SpaceOnboardingFlow } from "@components/SpaceOnboarding/SpaceOnboardingFlow";
import { useSpaceOnboardingGate } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { getLiveOnboardingSession } from "@components/SpaceOnboarding/onboardingSession";
import { onboardingPreview } from "@components/SpaceOnboarding/onboardingPreview";
import { SpaceSettingsModal } from "@components/SpaceSettings/SpaceSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import {
  createFileRoute,
  Outlet,
  useNavigate,
  useParams,
  useRouterState
} from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated/spaces/$spaceId")({
  component: observer(RouteComponent)
});

function RouteComponent() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { spaceId } = Route.useParams();
  const pathname = useRouterState({
    select: (state) =>
      state.matches[state.matches.length - 1]?.pathname ??
      state.location.pathname
  });
  const onBridgeRoute = pathname.includes("/bridges/");
  const onBrowseRoute = pathname.endsWith("/browse");
  const onGuideRoute = pathname.endsWith("/guide");

  const childParams = useParams({
    from: "/_authenticated/spaces/$spaceId/$channelId",
    shouldThrow: false
  });

  const space = app.spaces.get(spaceId);
  const { onboarding, preview } = useSpaceOnboardingGate(space);
  const { openModal } = useModal();

  useTrackGuideChannelView(
    space,
    onboarding ? null : (childParams?.channelId ?? null)
  );

  const exitPreview = () => {
    if (!space) return;
    onboardingPreview.exit();
    openModal(
      `space-settings-${space.id}`,
      <SpaceSettingsModal space={space} redirectTo="onboarding" />
    );
  };

  useEffect(() => {
    app.spaces.setActive(spaceId);
  }, [app, spaceId]);

  useEffect(() => {
    if (
      onboardingPreview.active &&
      onboardingPreview.active.spaceId !== spaceId
    )
      onboardingPreview.cancel();
  }, [spaceId]);

  useEffect(() => {
    if (childParams?.channelId) return;
    if (onBridgeRoute || onBrowseRoute || onGuideRoute) return;
    if (!app.isGatewayReady) return;
    if (onboarding) return;

    if (!space) return;

    const mostRecent = app.channels.getMostRecentChannelForSpace(spaceId);

    const preferred =
      (mostRecent?.canRedirect &&
      space.members.me?.canViewChannel(mostRecent) &&
      !app.channelFollows.isHidden(spaceId, mostRecent)
        ? mostRecent
        : null) ??
      app.channels.getFirstNavigableChannel(spaceId) ??
      space.channels.find(
        (ch) => ch.canRedirect && space.members.me?.canViewChannel(ch)
      );

    if (!preferred) return;

    app.channels.setActive(preferred.id);

    navigate({
      to: "/spaces/$spaceId/$channelId",
      params: { spaceId, channelId: preferred.id },
      replace: true
    });
  }, [
    childParams?.channelId,
    onBridgeRoute,
    onBrowseRoute,
    onGuideRoute,
    spaceId,
    app.isGatewayReady,
    onboarding
  ]);

  return (
    <Stack direction="row" width="100%" height="100%">
      {onboarding && space ? (
        <SpaceOnboardingFlow
          space={space}
          onboarding={onboarding}
          session={preview?.session ?? getLiveOnboardingSession(space.id)}
          preview={!!preview}
          onExitPreview={exitPreview}
        />
      ) : (
        <Outlet />
      )}
    </Stack>
  );
}
