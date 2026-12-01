import { useAppStore } from "@hooks/useStores";
import { hasSpaceProfileOverrides } from "@mutualzz/client";
import type { Snowflake } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export type ProfileView = "space" | "main";

export const useSpaceProfileView = (
  userId: Snowflake,
  spaceId: Snowflake | null | undefined
) => {
  const app = useAppStore();
  const space = spaceId ? app.spaces.get(spaceId) : undefined;
  const member = space ? space.members.get(userId) : undefined;
  const [view, setView] = useState<ProfileView>("space");

  useEffect(() => {
    setView("space");
  }, [spaceId, userId]);

  useQuery({
    queryKey: ["space-profile", spaceId, userId],
    enabled: !!space && !!member,
    staleTime: 30_000,
    queryFn: async () =>
      (await app.profiles.resolveSpaceProfile(spaceId!, userId, true)) ?? null
  });

  const spaceProfile = spaceId
    ? app.profiles.getSpaceProfile(spaceId, userId)
    : undefined;

  const hasCustomisations =
    !!space &&
    !!member &&
    (!!member.nickname ||
      !!member.avatar ||
      hasSpaceProfileOverrides(spaceProfile, member));

  const showingSpace = hasCustomisations && view === "space";

  const mergedProfile =
    showingSpace && spaceId
      ? app.profiles.getMergedSpaceProfile(spaceId, userId)
      : null;

  return {
    space: hasCustomisations ? space : undefined,
    member,
    spaceProfile,
    hasCustomisations,
    view,
    setView,
    showingSpace,
    mergedProfile
  };
};
