import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";
import type { MonitorHistory, StatusMonitor } from "./statusApi";
import { formatUptime, monitorStatusColor } from "./statusFormat";
import { UptimeBars } from "./UptimeBars";

export const MONITOR_NAME_KEYS = {
  app: "statusPage.monitors.app",
  api: "statusPage.monitors.api",
  gateway: "statusPage.monitors.gateway",
  "gateway-websocket": "statusPage.monitors.gatewayWebsocket",
  processes: "statusPage.monitors.processes",
  cdn: "statusPage.monitors.cdn",
  voice: "statusPage.monitors.voice",
  bridge: "statusPage.monitors.bridge",
  updates: "statusPage.monitors.updates",
  git: "statusPage.monitors.git",
  certificates: "statusPage.monitors.certificates"
} as const;

interface StatusMonitorRowProps {
  monitor: StatusMonitor;
  history: MonitorHistory | undefined;
  days: number;
}

export const StatusMonitorRow = ({
  monitor,
  history,
  days
}: StatusMonitorRowProps) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const nameKey =
    MONITOR_NAME_KEYS[monitor.id as keyof typeof MONITOR_NAME_KEYS];

  return (
    <Stack direction="column" gap={1.5}>
      <Stack direction="row" alignItems="center" gap={2}>
        <Stack direction="row" alignItems="baseline" gap={1.5} flex={1}>
          <Typography level="body-md" fontWeight="bold">
            {nameKey ? t(nameKey) : monitor.name}
          </Typography>
          {history?.uptime != null && (
            <Typography level="body-sm" textColor="muted">
              {t("statusPage.uptime", {
                uptime: formatUptime(history.uptime)
              })}
            </Typography>
          )}
        </Stack>
        {monitor.status === "up" && monitor.latencyMs !== null && (
          <Typography level="body-sm" textColor="muted">
            {t("statusPage.latency", { latency: monitor.latencyMs })}
          </Typography>
        )}
        <Typography
          level="body-sm"
          fontWeight="bold"
          css={{ color: monitorStatusColor(theme, monitor.status) }}
        >
          {t(`statusPage.monitorStatus.${monitor.status}`)}
        </Typography>
      </Stack>
      <UptimeBars daily={history?.daily ?? []} days={days} />
    </Stack>
  );
};
