import { useAppStore } from "@hooks/useStores";
import { useQuery } from "@tanstack/react-query";

export interface BridgeSummary {
  id: string;
  name: string;
  spaceId?: string;
  hubConnected?: boolean;
  onlineCount?: number;
  unread?: boolean;
  lastMessageId?: string | null;
  lastAckedId?: string | null;
  status?: number;
  role?: "admin" | "member";
}

export function useBridgeListSync(enabled = true) {
  const app = useAppStore();

  return useQuery({
    queryKey: ["me", "bridges"],
    queryFn: async () => {
      const bridges = await app.rest.get<BridgeSummary[]>("/@me/bridges");
      app.bridgeChat.setUnreadFromList(bridges);
      return bridges;
    },
    staleTime: Infinity,
    enabled: enabled && Boolean(app.account)
  });
}
