import type { Theme } from "@emotion/react";
import type { MonitorStatus, OverallStatus } from "./statusApi";

const DAY_MS = 24 * 60 * 60 * 1000;

export const formatUptime = (uptime: number) =>
  uptime >= 1 ? "100%" : `${(Math.floor(uptime * 10000) / 100).toFixed(2)}%`;

export const uptimeColor = (theme: Theme, uptime: number | null) => {
  if (uptime === null) return null;
  if (uptime >= 0.999) return theme.colors.success;
  if (uptime >= 0.95) return theme.colors.warning;
  return theme.colors.danger;
};

export const monitorStatusColor = (theme: Theme, status: MonitorStatus) => {
  if (status === "up") return theme.colors.success;
  if (status === "down") return theme.colors.danger;
  if (status === "maintenance") return theme.colors.info;
  return theme.typography.colors.muted;
};

export const overallStatusColor = (theme: Theme, status: OverallStatus) => {
  if (status === "operational") return theme.colors.success;
  if (status === "degraded") return theme.colors.warning;
  if (status === "outage") return theme.colors.danger;
  return theme.colors.info;
};

export const lastDays = (days: number, now = Date.now()) =>
  Array.from({ length: days }, (_, index) =>
    new Date(now - (days - 1 - index) * DAY_MS).toISOString().slice(0, 10)
  );

export const incidentColor = (
  theme: Theme,
  incident: { impact: "minor" | "major"; resolvedAt: number | null }
) => {
  if (incident.resolvedAt !== null) return theme.colors.success;
  return incident.impact === "major"
    ? theme.colors.danger
    : theme.colors.warning;
};
