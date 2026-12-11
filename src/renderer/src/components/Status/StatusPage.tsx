import { Paper } from "@components/Paper";
import {
  CircularProgress,
  Divider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  CheckCircleIcon,
  WarningCircleIcon,
  WifiSlashIcon,
  WrenchIcon,
  XCircleIcon
} from "@phosphor-icons/react";
import { Logo } from "@renderer/components/Logo";
import dayjs from "dayjs";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import {
  type OverallStatus,
  type StatusMaintenance,
  useIncidents,
  useStatus,
  useStatusHistory
} from "./statusApi";
import { IncidentCard } from "./IncidentCard";
import { overallStatusColor } from "./statusFormat";
import { StatusMonitorRow } from "./StatusMonitorRow";

const DEFAULT_HISTORY_DAYS = 90;

const OVERALL_ICONS = {
  operational: CheckCircleIcon,
  degraded: WarningCircleIcon,
  outage: XCircleIcon,
  maintenance: WrenchIcon
} satisfies Record<OverallStatus, unknown>;

const formatWindowTime = (timestamp: number) =>
  dayjs(timestamp).format("MMM D, h:mm A");

const MaintenanceWindowText = ({ window }: { window: StatusMaintenance }) => {
  const { t } = useTranslation("common");
  return (
    <Typography level="body-sm" textColor="muted">
      {t("statusPage.window", {
        start: formatWindowTime(window.startsAt),
        end: formatWindowTime(window.endsAt)
      })}
      {window.reason ? ` · ${window.reason}` : ""}
    </Typography>
  );
};

export const StatusPage = () => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const status = useStatus();
  const history = useStatusHistory();
  const incidents = useIncidents();
  const days = history.data?.days ?? DEFAULT_HISTORY_DAYS;

  const content = () => {
    if (status.isPending)
      return (
        <Stack justifyContent="center" py={8}>
          <CircularProgress />
        </Stack>
      );

    if (!status.data)
      return (
        <Paper
          variant="outlined"
          direction="column"
          alignItems="center"
          borderRadius={12}
          py={6}
          px={4}
          gap={2}
        >
          <WifiSlashIcon size={40} color={theme.typography.colors.muted} />
          <Typography level="body-lg" fontWeight="bold">
            {t("statusPage.unreachable")}
          </Typography>
          <Typography
            level="body-sm"
            textColor="muted"
            css={{ textAlign: "center" }}
          >
            {t("statusPage.unreachableBody")}
          </Typography>
        </Paper>
      );

    const data = status.data;
    const allMonitors = data.groups.flatMap((group) => group.monitors);
    const pastIncidents = (incidents.data?.incidents ?? []).filter(
      (incident) => incident.resolvedAt !== null
    );
    const OverallIcon = OVERALL_ICONS[data.status];
    const overallColor = overallStatusColor(theme, data.status);

    return (
      <>
        <Paper
          variant="outlined"
          direction="row"
          alignItems="center"
          borderRadius={12}
          py={3}
          px={4}
          gap={3}
          css={{ borderLeft: `4px solid ${overallColor}` }}
        >
          <OverallIcon size={32} weight="fill" color={overallColor} />
          <Stack direction="column" gap={0.5} flex={1}>
            <Typography level="title-md" fontWeight="bold">
              {t(`statusPage.overall.${data.status}`)}
            </Typography>
            {data.maintenance && (
              <MaintenanceWindowText window={data.maintenance} />
            )}
          </Stack>
        </Paper>

        {data.incidents.map((incident) => (
          <IncidentCard
            key={incident.id}
            incident={incident}
            monitors={allMonitors}
          />
        ))}

        {data.upcomingMaintenance.length > 0 && (
          <Paper
            variant="outlined"
            direction="column"
            borderRadius={12}
            py={3}
            px={4}
            gap={1.5}
          >
            <Stack direction="row" alignItems="center" gap={1.5}>
              <WrenchIcon size={18} color={theme.colors.info} />
              <Typography level="body-md" fontWeight="bold">
                {t("statusPage.upcoming")}
              </Typography>
            </Stack>
            {data.upcomingMaintenance.map((window) => (
              <MaintenanceWindowText key={window.startsAt} window={window} />
            ))}
          </Paper>
        )}

        {data.groups.map((group) => (
          <Stack key={group.id} direction="column" gap={1.5}>
            <Typography
              level="body-sm"
              fontWeight="bold"
              textColor="muted"
              css={{ textTransform: "uppercase", letterSpacing: "0.04em" }}
            >
              {t(`statusPage.groups.${group.id}`)}
            </Typography>
            <Paper
              variant="outlined"
              direction="column"
              borderRadius={12}
              py={3}
              px={4}
              gap={3}
            >
              {group.monitors.map((monitor, index) => (
                <Fragment key={monitor.id}>
                  {index > 0 && <Divider />}
                  <StatusMonitorRow
                    monitor={monitor}
                    history={history.data?.monitors.find(
                      (entry) => entry.id === monitor.id
                    )}
                    days={days}
                  />
                </Fragment>
              ))}
            </Paper>
          </Stack>
        ))}

        {incidents.data && (
          <Stack direction="column" gap={1.5}>
            <Typography
              level="body-sm"
              fontWeight="bold"
              textColor="muted"
              css={{ textTransform: "uppercase", letterSpacing: "0.04em" }}
            >
              {t("statusPage.pastIncidents")}
            </Typography>
            {pastIncidents.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("statusPage.noPastIncidents", {
                  days: incidents.data.days
                })}
              </Typography>
            ) : (
              pastIncidents.map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  monitors={allMonitors}
                />
              ))
            )}
          </Stack>
        )}
      </>
    );
  };

  return (
    <Stack
      direction="column"
      alignItems="center"
      width="100%"
      height="100%"
      px={3}
      py={{ xs: 4, sm: 8 }}
      css={{ overflowY: "auto", boxSizing: "border-box" }}
    >
      <Stack direction="column" width="100%" maxWidth="760px" gap={4}>
        <Stack direction="row" alignItems="center" gap={3}>
          <Logo style={{ width: 48, height: 48 }} />
          <Stack direction="column" gap={0.5}>
            <Typography level="h5" fontWeight="bold">
              {t("statusPage.title")}
            </Typography>
            {status.data?.updatedAt && (
              <Typography level="body-sm" textColor="muted">
                {t("statusPage.updated", {
                  time: dayjs(status.data.updatedAt).fromNow()
                })}
              </Typography>
            )}
          </Stack>
        </Stack>
        {content()}
      </Stack>
    </Stack>
  );
};
