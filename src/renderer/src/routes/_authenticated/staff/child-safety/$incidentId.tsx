import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { ChildSafetyBadges } from "@components/Staff/childSafety/ChildSafetyBadges";
import { useAppStore } from "@hooks/useStores";
import type {
  APIChildSafetyIncident,
  APIChildSafetyIncidentDetail,
  APIChildSafetyUser
} from "@mutualzz/types";
import { Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { ArrowLeftIcon, ShieldWarningIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const Route = createFileRoute(
  "/_authenticated/staff/child-safety/$incidentId"
)({
  component: StaffChildSafetyIncidentRoute
});

const formatDate = (date: Date | string | null) =>
  date ? dayjs(date).format("MMM D, YYYY h:mm A") : "-";

const Section = ({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) => {
  const app = useAppStore();
  return (
    <Paper
      variant="soft"
      borderRadius={10}
      p={1.5}
      boxShadow="none !important"
      direction="column"
      spacing={1}
      elevation={app.settings?.preferEmbossed ? 1 : 0}
    >
      <Typography level="title-sm">{title}</Typography>
      {children}
    </Paper>
  );
};

const DetailRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <Stack direction="row" spacing={1.5} alignItems="baseline">
    <Typography level="body-xs" textColor="muted" width={140} flexShrink={0}>
      {label}
    </Typography>
    <Typography level="body-sm" css={{ wordBreak: "break-all" }}>
      {value}
    </Typography>
  </Stack>
);

const UserRow = ({
  user,
  extra
}: {
  user: APIChildSafetyUser;
  extra?: string;
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation("staff");

  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      spacing={1}
    >
      <Stack direction="column" spacing={0.1}>
        <Typography level="body-sm">
          <b>{user.globalName || user.username}</b> @{user.username}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("childSafety.joined", {
            date: dayjs(user.createdAt).format("MMM D, YYYY")
          })}
          {extra ? ` · ${extra}` : ""}
        </Typography>
      </Stack>
      <Button
        size="sm"
        variant="soft"
        color="neutral"
        onClick={() =>
          navigate({ to: "/staff/users/$userId", params: { userId: user.id } })
        }
      >
        {t("childSafety.viewAccount")}
      </Button>
    </Stack>
  );
};

const UserList = ({
  title,
  rows
}: {
  title: string;
  rows: { user: APIChildSafetyUser; extra?: string }[];
}) => {
  const { t } = useTranslation("staff");
  return (
    <Stack direction="column" spacing={0.75}>
      <Typography level="body-xs" fontWeight={700} textColor="muted">
        {title}
      </Typography>
      {rows.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("childSafety.none")}
        </Typography>
      ) : (
        rows.map((row) => (
          <UserRow key={row.user.id} user={row.user} extra={row.extra} />
        ))
      )}
    </Stack>
  );
};

const IncidentList = ({
  title,
  incidents
}: {
  title: string;
  incidents: APIChildSafetyIncident[];
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation("staff");

  return (
    <Section title={title}>
      {incidents.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("childSafety.none")}
        </Typography>
      ) : (
        incidents.map((incident) => (
          <Stack
            key={incident.id}
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={1}
            css={{ cursor: "pointer" }}
            onClick={() =>
              navigate({
                to: "/staff/child-safety/$incidentId",
                params: { incidentId: incident.id }
              })
            }
          >
            <Typography level="body-sm">
              {t("childSafety.incidentTitle", { id: incident.id })}
              {" · "}
              {incident.user?.username ?? incident.userId}
              {" · "}
              {formatDate(incident.uploadedAt)}
            </Typography>
            <ChildSafetyBadges incident={incident} />
          </Stack>
        ))
      )}
    </Section>
  );
};

function StaffChildSafetyIncidentRoute() {
  const { incidentId } = Route.useParams();
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;
  const [holdReason, setHoldReason] = useState("");

  const queryKey = ["staff-child-safety-incident", incidentId];

  const {
    data: detail,
    isLoading,
    error
  } = useQuery({
    queryKey,
    queryFn: () =>
      app.rest.get<APIChildSafetyIncidentDetail>(
        `/staff/child-safety/${incidentId}`
      )
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ["staff-child-safety"] });
    queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
  };

  const { mutate: setLegalHold, isPending: savingHold } = useMutation({
    mutationKey: ["staff-child-safety-legal-hold", incidentId],
    mutationFn: (legalHold: boolean) =>
      app.rest.put(`/staff/child-safety/${incidentId}/legal-hold`, {
        legalHold,
        reason: holdReason
      }),
    onSuccess: () => {
      setHoldReason("");
      refresh();
      toast.success(t("childSafety.holdUpdated"));
    },
    onError: (err) =>
      toast.error(
        err instanceof Error ? err.message : t("childSafety.errorUpdate")
      )
  });

  const { mutate: retryReport, isPending: retrying } = useMutation({
    mutationKey: ["staff-child-safety-retry", incidentId],
    mutationFn: () =>
      app.rest.post(`/staff/child-safety/${incidentId}/retry`, {}),
    onSuccess: () => {
      refresh();
      toast.success(t("childSafety.retried"));
    },
    onError: (err) =>
      toast.error(
        err instanceof Error ? err.message : t("childSafety.errorUpdate")
      )
  });

  const incident = detail?.incident;
  const review = detail?.spaceReview;

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("nav.childSafety")}
        icon={<ShieldWarningIcon size={22} weight="fill" />}
      />

      <Paper
        flex={1}
        height="100%"
        overflow="auto"
        width="100%"
        spacing={1.25}
        alignItems="center"
        borderTopRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        borderBottomRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        elevation={embossed ? 2 : 0}
        direction="column"
        px={{ xs: 1, sm: 3 }}
        py={{ xs: 1, sm: 3 }}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <Stack direction="column" spacing={1.5} width="100%" maxWidth={720}>
          <Button
            size="sm"
            variant="soft"
            color="neutral"
            startDecorator={<ArrowLeftIcon size={16} />}
            css={{ alignSelf: "flex-start" }}
            onClick={() => navigate({ to: "/staff/child-safety" })}
          >
            {t("childSafety.back")}
          </Button>

          {isLoading && (
            <ListSkeleton label={t("home.loading")} count={3} lines={3} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("childSafety.errorLoad")}
            </Typography>
          )}

          {incident && detail && (
            <>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
              >
                <Typography level="title-md">
                  {t("childSafety.incidentTitle", { id: incident.id })}
                </Typography>
                <ChildSafetyBadges incident={incident} />
              </Stack>

              <Typography level="body-sm" textColor="muted">
                {t("childSafety.metadataNotice")}
              </Typography>

              <Section title={t("childSafety.uploader")}>
                {incident.user ? (
                  <UserRow user={incident.user} />
                ) : (
                  <Typography level="body-sm">{incident.userId}</Typography>
                )}
              </Section>

              <Section title={t("childSafety.details")}>
                <DetailRow
                  label={t("childSafety.uploadedAt")}
                  value={formatDate(incident.uploadedAt)}
                />
                <DetailRow
                  label={t("childSafety.filename")}
                  value={incident.filename}
                />
                <DetailRow
                  label={t("childSafety.fileType")}
                  value={incident.mimeType}
                />
                <DetailRow
                  label={t("childSafety.sha256")}
                  value={incident.sha256}
                />
                <DetailRow
                  label={t("childSafety.ipAddress")}
                  value={incident.ipAddress}
                />
                <DetailRow
                  label={t("childSafety.uploadPath")}
                  value={incident.route}
                />
                {incident.spaceId && (
                  <DetailRow
                    label={t("childSafety.space")}
                    value={incident.spaceId}
                  />
                )}
                {incident.channelId && (
                  <DetailRow
                    label={t("childSafety.channel")}
                    value={incident.channelId}
                  />
                )}
                {incident.postId && (
                  <DetailRow
                    label={t("childSafety.post")}
                    value={incident.postId}
                  />
                )}
              </Section>

              <Section title={t("childSafety.cyberTipline")}>
                <DetailRow
                  label={t("childSafety.reportId")}
                  value={incident.ncmecReportId ?? "-"}
                />
                <DetailRow
                  label={t("childSafety.attempts")}
                  value={incident.ncmecAttempts}
                />
                <DetailRow
                  label={t("childSafety.submittedAt")}
                  value={formatDate(incident.ncmecSubmittedAt)}
                />
                {incident.lastError && (
                  <DetailRow
                    label={t("childSafety.lastError")}
                    value={incident.lastError}
                  />
                )}
                {incident.ncmecStatus === "failed" && incident.quarantined && (
                  <Button
                    size="sm"
                    variant="soft"
                    color="warning"
                    disabled={retrying}
                    css={{ alignSelf: "flex-start" }}
                    onClick={() => retryReport()}
                  >
                    {t("childSafety.retry")}
                  </Button>
                )}
              </Section>

              <Section title={t("childSafety.legalHold")}>
                <Typography level="body-sm">
                  {incident.legalHold
                    ? t("childSafety.legalHoldActive", {
                        reason: incident.legalHoldReason ?? ""
                      })
                    : t("childSafety.legalHoldInactive")}
                </Typography>
                <Textarea
                  value={holdReason}
                  onChange={(event) => setHoldReason(event.target.value)}
                  placeholder={t("childSafety.holdReasonPlaceholder")}
                  rows={2}
                />
                <Button
                  size="sm"
                  variant="soft"
                  color={incident.legalHold ? "danger" : "primary"}
                  disabled={savingHold || holdReason.trim().length === 0}
                  css={{ alignSelf: "flex-start" }}
                  onClick={() => setLegalHold(!incident.legalHold)}
                >
                  {incident.legalHold
                    ? t("childSafety.clearHold")
                    : t("childSafety.placeHold")}
                </Button>
              </Section>

              {incident.spaceId && (
                <Section title={t("childSafety.spaceReview")}>
                  {review?.space ? (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                    >
                      <Stack direction="column" spacing={0.1}>
                        <Typography level="body-sm">
                          <b>{review.space.name}</b>
                        </Typography>
                        <Typography
                          level="body-xs"
                          color={review.space.lockedDown ? "danger" : "neutral"}
                        >
                          {review.space.lockedDown
                            ? t("childSafety.lockedDown")
                            : t("childSafety.notLockedDown")}
                        </Typography>
                      </Stack>
                      <Button
                        size="sm"
                        variant="soft"
                        color="neutral"
                        onClick={() =>
                          navigate({
                            to: "/staff/spaces/$spaceId",
                            params: { spaceId: review.space?.id ?? "" }
                          })
                        }
                      >
                        {t("childSafety.viewSpace")}
                      </Button>
                    </Stack>
                  ) : (
                    <Typography level="body-sm" textColor="muted">
                      {t("childSafety.spaceMissing")}
                    </Typography>
                  )}

                  {review && (
                    <>
                      <UserList
                        title={t("childSafety.owner")}
                        rows={review.owner ? [{ user: review.owner }] : []}
                      />
                      <UserList
                        title={t("childSafety.moderators")}
                        rows={review.moderators.map((user) => ({ user }))}
                      />
                      <UserList
                        title={t("childSafety.inviteCreators")}
                        rows={review.inviteCreators.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.inviteStats", {
                            invites: row.invites,
                            uses: row.uses
                          })
                        }))}
                      />
                      <UserList
                        title={t("childSafety.recentUploaders")}
                        rows={review.recentUploaders.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.messageStats", {
                            count: row.messages
                          })
                        }))}
                      />
                      <UserList
                        title={t("childSafety.membersWithIncidents")}
                        rows={review.membersWithIncidents.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.incidentStats", {
                            count: row.incidents
                          })
                        }))}
                      />
                    </>
                  )}
                </Section>
              )}

              <IncidentList
                title={t("childSafety.otherIncidents")}
                incidents={detail.otherIncidentsFromUser}
              />
              <IncidentList
                title={t("childSafety.sameIp")}
                incidents={detail.sameIpIncidents}
              />
            </>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
