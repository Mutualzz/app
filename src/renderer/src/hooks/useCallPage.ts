import { useAppStore } from "@hooks/useStores";
import { useLayoutEffect } from "react";

export function useCallPage(channelId: string | undefined) {
  const app = useAppStore();

  useLayoutEffect(() => {
    if (!channelId) return;

    app.callStage.openPage(channelId);
    return () => app.callStage.closePage(channelId);
  }, [app, channelId]);
}
