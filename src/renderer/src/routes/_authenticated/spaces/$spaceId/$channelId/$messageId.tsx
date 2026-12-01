import { getAppStore } from "@hooks/useStores";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/spaces/$spaceId/$channelId/$messageId"
)({
  beforeLoad: ({ params: { spaceId, channelId, messageId } }): never => {
    const app = getAppStore();
    const isTextChannel = app.channels.get(channelId)?.isTextChannel;
    app.requestJumpToMessage(channelId, messageId);

    throw redirect({
      to: "/spaces/$spaceId/$channelId",
      params: { spaceId, channelId },
      search: isTextChannel ? {} : { chat: true },
      replace: true
    });
  }
});
