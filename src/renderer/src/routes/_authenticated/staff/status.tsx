import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffIncidentComposer } from "@components/Staff/status/StaffIncidentComposer";
import { StaffIncidentItem } from "@components/Staff/status/StaffIncidentItem";
import { StaffMaintenanceCard } from "@components/Staff/status/StaffMaintenanceCard";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { useIncidents, useStatus } from "@components/Status/statusApi";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ArrowSquareOutIcon, HeartbeatIcon } from "@phosphor-icons/react";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/status")({
  component: observer(StaffStatusRoute)
});

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <Typography level="body-sm" fontWeight="bold" textColor="muted">
    {children}
  </Typography>
);

function StaffStatusRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const isDeveloper = !!app.account?.isDeveloper;
  const embossed = app.settings?.preferEmbossed;
  const status = useStatus();
  const incidents = useIncidents();

  if (!isDeveloper) return <Navigate to="/staff" replace />;

  const monitors = status.data?.groups.flatMap((group) => group.monitors) ?? [];
  const allIncidents = incidents.data?.incidents ?? [];
  const ongoing = allIncidents.filter(
    (incident) => incident.resolvedAt === null
  );
  const resolved = allIncidents.filter(
    (incident) => incident.resolvedAt !== null
  );

  const body = () => {
    if (status.isPending)
      return <ListSkeleton label={t("home.loading")} count={4} />;

    if (!status.data)
      return (
        <Typography level="body-sm" textColor="muted">
          {t("statusAdmin.errors.load")}
        </Typography>
      );

    return (
      <>
        <StaffMaintenanceCard maintenance={status.data.maintenance} />
        <StaffIncidentComposer monitors={monitors} />

        <SectionLabel>{t("statusAdmin.incidents.ongoing")}</SectionLabel>
        {ongoing.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("statusAdmin.incidents.none")}
          </Typography>
        ) : (
          ongoing.map((incident) => (
            <StaffIncidentItem
              key={`${incident.id}-${incident.status}`}
              incident={incident}
              monitors={monitors}
            />
          ))
        )}

        {resolved.length > 0 && (
          <>
            <SectionLabel>
              {t("statusAdmin.incidents.recent", {
                days: incidents.data?.days ?? 14
              })}
            </SectionLabel>
            {resolved.map((incident) => (
              <StaffIncidentItem
                key={incident.id}
                incident={incident}
                monitors={monitors}
              />
            ))}
          </>
        )}
      </>
    );
  };

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("pages.status")}
        icon={<HeartbeatIcon size={22} weight="fill" />}
        trailing={
          <Button
            size="sm"
            variant="soft"
            startDecorator={<ArrowSquareOutIcon />}
            onClick={() => void navigate({ to: "/status" })}
          >
            {t("statusAdmin.openPage")}
          </Button>
        }
      />

      <Paper
        flex={1}
        height="100%"
        overflow="auto"
        width="100%"
        alignItems="center"
        borderTopRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        borderBottomRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        elevation={embossed ? 2 : 0}
        direction="column"
        px={{ xs: "0.5rem", sm: 3 }}
        py={{ xs: "0.5rem", sm: 3 }}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <Stack direction="column" gap={3} width="100%" maxWidth={720}>
          {body()}
        </Stack>
      </Paper>
    </Stack>
  );
}
