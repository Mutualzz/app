import { getAppStore } from "@hooks/useStores";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/@me/$channelId/$messageId"
)({
  beforeLoad: ({ params: { channelId, messageId } }): never => {
    getAppStore().requestJumpToMessage(channelId, messageId);

    throw redirect({
      to: "/@me/$channelId",
      params: { channelId },
      replace: true
    });
  }
});
