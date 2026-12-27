import { SpaceGuidePage } from "@components/SpaceGuide/SpaceGuidePage";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import { isSpaceGuideActive } from "@components/SpaceGuide/spaceGuide.utils";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { ChannelViewSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/spaces/$spaceId/guide")({
  component: observer(RouteComponent)
});

function RouteComponent() {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const navigate = useNavigate();
  const { spaceId } = Route.useParams();
  const space = app.spaces.get(spaceId);
  const onboardingQuery = useSpaceOnboarding(spaceId);
  const guideQuery = useSpaceGuide(spaceId, !!onboardingQuery.data?.enabled);
  const loading =
    onboardingQuery.isLoading ||
    (!!onboardingQuery.data?.enabled && guideQuery.isLoading);
  const active = isSpaceGuideActive(onboardingQuery.data, guideQuery.data);

  useEffect(() => {
    app.spaces.setActive(spaceId);
    app.channels.unsetActive();
  }, [app, spaceId]);

  useEffect(() => {
    if (!loading && !active)
      navigate({
        to: "/spaces/$spaceId",
        params: { spaceId },
        replace: true
      });
  }, [loading, active, navigate, spaceId]);

  if (!space || !active || !guideQuery.data)
    return <ChannelViewSkeleton label={t("guide.title")} />;

  return <SpaceGuidePage space={space} guide={guideQuery.data} />;
}
