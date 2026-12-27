import { BrowseChannels } from "@components/Channel/BrowseChannels";
import { ChannelViewSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import { createFileRoute } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/spaces/$spaceId/browse")({
  component: observer(RouteComponent)
});

function RouteComponent() {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { spaceId } = Route.useParams();
  const space = app.spaces.get(spaceId);

  useEffect(() => {
    app.spaces.setActive(spaceId);
    app.channels.unsetActive();
  }, [app, spaceId]);

  if (!space) return <ChannelViewSkeleton label={t("browseChannels.title")} />;

  return <BrowseChannels space={space} />;
}
