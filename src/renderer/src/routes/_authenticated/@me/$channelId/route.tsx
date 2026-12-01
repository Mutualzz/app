import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { useAppStore } from "@hooks/useStores";
import { Paper } from "@components/Paper";
import { DMChannelView } from "@components/Views/DMChannelView";

export const Route = createFileRoute("/_authenticated/@me/$channelId")({
  component: observer(RouteComponent)
});

function RouteComponent(): ReactNode {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const navigate = useNavigate();
  const { channelId } = Route.useParams();

  const needsReopen =
    app.isGatewayReady &&
    app.jumpToMessage?.channelId === channelId &&
    !app.channels.has(channelId);

  useEffect(() => {
    app.spaces.unsetActive();
    app.channels.setActive(channelId);
    app.channels.setMostRecentChannelForSpace("@me", channelId);

    return () => {
      app.channels.unsetActive();
    };
  }, [channelId, app.isGatewayReady]);

  useEffect(() => {
    if (!needsReopen) return;

    let isCancelled = false;

    app.channels.reopenDM(channelId).catch(() => {
      if (isCancelled) return;
      toast.error(t("message.jumpFailed"));
      navigate({ to: "/@me", replace: true });
      app.clearJumpToMessage();
    });

    return () => {
      isCancelled = true;
    };
  }, [app, channelId, navigate, needsReopen, t]);

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 3 : 0}
      direction="column"
      flex="1 1 auto"
      overflow="hidden"
      borderLeft="0 !important"
      borderRight="0 !important"
      borderBottom="0 !important"
    >
      <DMChannelView />
    </Paper>
  );
}
