import { useAppStore } from "@hooks/useStores";
import type { APIChangelog, Snowflake } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

export const useChangelog = (changelogId: Snowflake | null, enabled = true) => {
  const app = useAppStore();

  return useQuery({
    queryKey: ["changelog", changelogId],
    queryFn: () => app.rest.get<APIChangelog>(`/changelogs/${changelogId}`),
    enabled: enabled && !!changelogId,
    staleTime: 5 * 60_000,
    retry: false
  });
};
