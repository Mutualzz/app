import { useAppStore } from "@hooks/useStores";
import { Navigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

export const OnboardingExit = observer(() => {
  const app = useAppStore();
  const [spaceId] = useState(
    () => app.onboardingSpaceId ?? app.spaces.positioned[0]?.id
  );

  useEffect(() => {
    app.setOnboardingSpace(null);
  }, [app]);

  const space = spaceId ? app.spaces.get(spaceId) : undefined;
  if (!space) return <Navigate to="/feed" replace />;

  const channel = app.channels.getFirstNavigableChannel(space.id);
  if (!channel)
    return (
      <Navigate to="/spaces/$spaceId" params={{ spaceId: space.id }} replace />
    );

  return (
    <Navigate
      to="/spaces/$spaceId/$channelId"
      params={{ spaceId: space.id, channelId: channel.id }}
      replace
    />
  );
});
