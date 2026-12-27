import { useAppStore } from "@hooks/useStores";
import { minecraftServerLabel } from "@mutualzz/client";
import { useQuery } from "@tanstack/react-query";

interface BridgeServerInfo {
  serverId: string;
  displayName: string;
}

export const useBridgeServerLabel = (bridgeId: string) => {
  const app = useAppStore();
  const { data } = useQuery({
    queryKey: ["me", "bridges", bridgeId],
    queryFn: () =>
      app.rest.get<{ servers?: BridgeServerInfo[] }>(
        `/@me/bridges/${bridgeId}`
      ),
    staleTime: 60_000
  });

  return (serverId: string) =>
    minecraftServerLabel(
      data?.servers?.find((server) => server.serverId === serverId) ?? {
        serverId
      }
    );
};

export const useBridgeConnection = (bridgeId: string) => {
  const app = useAppStore();
  const { data } = useQuery({
    queryKey: ["me", "bridges", bridgeId],
    queryFn: () =>
      app.rest.get<{ spaceId?: string; hubConnected?: boolean }>(
        `/@me/bridges/${bridgeId}`
      ),
    staleTime: 15_000
  });

  return { spaceId: data?.spaceId, hubConnected: data?.hubConnected };
};

export const useBridgeModerationServers = (bridgeId: string) => {
  const app = useAppStore();
  const { data } = useQuery({
    queryKey: ["me", "bridges", bridgeId],
    queryFn: () =>
      app.rest.get<{ moderationServers?: string[] }>(
        `/@me/bridges/${bridgeId}`
      ),
    staleTime: 0
  });

  return data?.moderationServers;
};
