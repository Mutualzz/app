import { useAppStore } from "@hooks/useStores";
import type { APIChannelCommands } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";

const COMMANDS_STALE_MS = 30_000;

export const useChannelCommands = (
  channel: Channel | null,
  enabled: boolean
) => {
  const app = useAppStore();

  return useQuery({
    queryKey: ["channel-commands", channel?.id],
    queryFn: () =>
      app.rest.get<APIChannelCommands>(`/channels/${channel?.id}/commands`),
    enabled: enabled && !!channel,
    staleTime: COMMANDS_STALE_MS
  });
};
