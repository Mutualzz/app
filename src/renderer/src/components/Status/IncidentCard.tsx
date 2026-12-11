import { Paper } from "@components/Paper";
import { Divider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import dayjs from "dayjs";
import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Incident, StatusMonitor } from "./statusApi";
import { incidentColor } from "./statusFormat";
import { MONITOR_NAME_KEYS } from "./StatusMonitorRow";

interface IncidentCardProps {
  incident: Incident;
  monitors: StatusMonitor[];
  trailing?: ReactNode;
  footer?: ReactNode;
}

export const IncidentCard = ({
  incident,
  monitors,
  trailing,
  footer
}: IncidentCardProps) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const color = incidentColor(theme, incident);

  const affectedNames = incident.monitorIds.map((monitorId) => {
    const nameKey =
      MONITOR_NAME_KEYS[monitorId as keyof typeof MONITOR_NAME_KEYS];
    if (nameKey) return t(nameKey);
    return (
      monitors.find((monitor) => monitor.id === monitorId)?.name ?? monitorId
    );
  });

  return (
    <Paper
      variant="outlined"
      direction="column"
      borderRadius={12}
      py={3}
      px={4}
      gap={2}
      css={{ borderLeft: `4px solid ${color}` }}
    >
      <Stack direction="row" alignItems="flex-start" gap={2}>
        <Stack direction="column" gap={0.5} flex={1} minWidth={0}>
          <Typography level="body-md" fontWeight="bold">
            {incident.title}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t(`statusPage.impact.${incident.impact}`)}
            {affectedNames.length > 0 &&
              ` · ${t("statusPage.affects", { services: affectedNames.join(", ") })}`}
          </Typography>
        </Stack>
        {trailing}
      </Stack>
      <Stack direction="column" gap={1.5}>
        {incident.updates.map((update, index) => (
          <Fragment key={update.id}>
            {index > 0 && <Divider />}
            <Stack direction="column" gap={0.5}>
              <Stack direction="row" gap={1.5} alignItems="baseline">
                <Typography
                  level="body-sm"
                  fontWeight="bold"
                  css={{ color: index === 0 ? color : undefined }}
                >
                  {t(`statusPage.incidentStatus.${update.status}`)}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {dayjs(update.createdAt).format("MMM D, h:mm A")}
                </Typography>
              </Stack>
              <Typography level="body-sm" css={{ whiteSpace: "pre-wrap" }}>
                {update.body}
              </Typography>
            </Stack>
          </Fragment>
        ))}
      </Stack>
      {footer}
    </Paper>
  );
};
