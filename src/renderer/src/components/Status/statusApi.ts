import { type QueryClient, useQuery } from "@tanstack/react-query";

const STATUS_API_URL =
  import.meta.env.VITE_STATUS_API_URL ?? "https://status-api.mutualzz.com";

const STATUS_REFRESH_MS = 30_000;
const HISTORY_REFRESH_MS = 5 * 60_000;

export type OverallStatus =
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance";

export type MonitorStatus = "up" | "down" | "maintenance" | "unknown";

export type MonitorGroupId = "core" | "media" | "other";

export interface StatusMaintenance {
  startsAt: number;
  endsAt: number;
  reason: string | null;
}

export type IncidentStatus =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved";

export type IncidentImpact = "minor" | "major";

export const INCIDENT_STATUSES: IncidentStatus[] = [
  "investigating",
  "identified",
  "monitoring",
  "resolved"
];

export const INCIDENT_IMPACTS: IncidentImpact[] = ["minor", "major"];

export interface IncidentUpdate {
  id: number;
  status: IncidentStatus;
  body: string;
  createdAt: number;
}

export interface Incident {
  id: number;
  title: string;
  impact: IncidentImpact;
  status: IncidentStatus;
  monitorIds: string[];
  createdAt: number;
  updatedAt: number;
  resolvedAt: number | null;
  updates: IncidentUpdate[];
}

export interface IncidentsResponse {
  days: number;
  incidents: Incident[];
}

export interface StatusMonitor {
  id: string;
  name: string;
  status: MonitorStatus;
  since: number | null;
  latencyMs: number | null;
}

export interface StatusResponse {
  status: OverallStatus;
  updatedAt: number | null;
  maintenance: StatusMaintenance | null;
  upcomingMaintenance: StatusMaintenance[];
  incidents: Incident[];
  groups: { id: MonitorGroupId; monitors: StatusMonitor[] }[];
}

export interface DailyUptime {
  day: string;
  uptime: number | null;
  latencyMs: number | null;
}

export interface MonitorHistory {
  id: string;
  uptime: number | null;
  daily: DailyUptime[];
  hourlyLatency: { hourStart: number; latencyMs: number }[];
}

export interface HistoryResponse {
  days: number;
  monitors: MonitorHistory[];
}

const fetchJson = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${STATUS_API_URL}${path}`, {
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new Error(`Status API answered ${response.status}`);
  return (await response.json()) as T;
};

export const useStatus = () =>
  useQuery({
    queryKey: ["status-page", "status"],
    queryFn: () => fetchJson<StatusResponse>("/api/status"),
    refetchInterval: STATUS_REFRESH_MS,
    refetchOnWindowFocus: true
  });

export const useStatusHistory = () =>
  useQuery({
    queryKey: ["status-page", "history"],
    queryFn: () => fetchJson<HistoryResponse>("/api/history"),
    refetchInterval: HISTORY_REFRESH_MS
  });

export const useIncidents = () =>
  useQuery({
    queryKey: ["status-page", "incidents"],
    queryFn: () => fetchJson<IncidentsResponse>("/api/incidents"),
    refetchInterval: STATUS_REFRESH_MS
  });

export const refreshStatusQueries = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: ["status-page"] });
