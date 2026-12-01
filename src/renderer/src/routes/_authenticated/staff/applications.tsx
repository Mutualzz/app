import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppStore } from "@hooks/useStores";
import type { AppealStatus } from "@mutualzz/types";
import { Option, Select, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { HandshakeIcon } from "@phosphor-icons/react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const Route = createFileRoute("/_authenticated/staff/applications")({
  component: observer(StaffApplicationsRoute)
});

const ANY = "any";
const QUERY_KEY = "staff-applications";
const statusValues = ["pending", "accepted", "rejected"] as const;

const statusColors: Record<AppealStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  accepted: "success",
  rejected: "danger"
};

function StaffApplicationsRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const embossed = app.settings?.preferEmbossed;

  const [status, setStatus] = useState<string>("pending");
  const [responses, setResponses] = useState<Record<string, string>>({});
  const effectiveStatus = status === ANY ? undefined : status;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: [QUERY_KEY, effectiveStatus],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffApplications({
        status: effectiveStatus,
        before: pageParam
      });
      if (!ack.ok) throw new Error(ack.message);
      return { applications: ack.applications, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.applications[lastPage.applications.length - 1]?.id
        : undefined
  });

  const applications = data?.pages.flatMap((page) => page.applications) ?? [];

  const { mutate: review, isPending: reviewing } = useMutation({
    mutationKey: ["staff-review-application"],
    mutationFn: async ({
      applicationId,
      accepted
    }: {
      applicationId: string;
      accepted: boolean;
    }) => {
      const ack = await app.gateway.reviewStaffApplication(
        applicationId,
        accepted,
        responses[applicationId]?.trim() || undefined
      );
      if (!ack.ok) throw new Error(ack.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["staff-space"] });
      queryClient.invalidateQueries({ queryKey: ["staff-spaces"] });
    },
    onError: (exception) =>
      toast.error(exception.message || t("appeals.errorUpdate"))
  });

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("nav.applications")}
        icon={<HandshakeIcon size={22} weight="fill" />}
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
        px={{ xs: "0.5rem", sm: 3 }}
        py={{ xs: "0.5rem", sm: 3 }}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <Stack direction="column" spacing={1.5} width="100%" maxWidth={640}>
          <Select
            value={status}
            onValueChange={(value) => setStatus(String(value))}
          >
            <Option value={ANY}>{t("appeals.anyStatus")}</Option>
            {statusValues.map((value) => (
              <Option key={value} value={value}>
                {t(`appeals.status.${value}`)}
              </Option>
            ))}
          </Select>

          {isFetching && applications.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={3} />
          )}

          {!isFetching && applications.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {error?.message || t("applications.empty")}
            </Typography>
          )}

          <Stack direction="column" spacing={0.75}>
            {applications.map((application) => (
              <Paper
                key={application.id}
                variant="soft"
                borderRadius={10}
                p={1.5}
                boxShadow="none !important"
                direction="column"
                spacing={1}
                elevation={embossed ? 1 : 0}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    minWidth={0}
                  >
                    <SpaceIcon space={application.space} size={36} />
                    <Stack direction="column" spacing={0.1} minWidth={0}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Typography fontWeight={600}>
                          {application.space.name}
                        </Typography>
                        <SpaceBadge flags={application.space.flags} />
                      </Stack>
                      <Typography level="body-xs" textColor="muted">
                        {[
                          application.user.globalName ||
                            application.user.username,
                          tSpace("roles.memberCount", {
                            count: application.space.memberCount
                          }),
                          dayjs(application.createdAt).format(
                            "MMM D, YYYY h:mm A"
                          )
                        ].join(" • ")}
                      </Typography>
                    </Stack>
                  </Stack>
                  <Typography
                    level="body-xs"
                    fontWeight={700}
                    color={statusColors[application.status]}
                    css={{ textTransform: "uppercase" }}
                  >
                    {t(`appeals.status.${application.status}`)}
                  </Typography>
                </Stack>

                <Typography
                  level="body-sm"
                  css={{
                    opacity: 0.85,
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere"
                  }}
                >
                  {application.pitch}
                </Typography>

                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  css={{ alignSelf: "flex-start" }}
                  onClick={() =>
                    navigate({
                      to: "/staff/spaces/$spaceId",
                      params: { spaceId: application.spaceId }
                    })
                  }
                >
                  {t("report.openSpacePanel")}
                </Button>

                {application.status === "pending" && (
                  <>
                    <Textarea
                      value={responses[application.id] ?? ""}
                      maxLength={512}
                      onChange={(event) =>
                        setResponses((previous) => ({
                          ...previous,
                          [application.id]: event.target.value
                        }))
                      }
                      placeholder={t("appeals.responsePlaceholder")}
                      rows={2}
                    />
                    <Stack direction="row" spacing={1}>
                      {app.account?.isFounder && (
                        <Button
                          size="sm"
                          color="success"
                          variant="soft"
                          disabled={reviewing}
                          onClick={() =>
                            review({
                              applicationId: application.id,
                              accepted: true
                            })
                          }
                        >
                          {t("appeals.accept")}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        color="danger"
                        variant="soft"
                        disabled={reviewing}
                        onClick={() =>
                          review({
                            applicationId: application.id,
                            accepted: false
                          })
                        }
                      >
                        {t("appeals.reject")}
                      </Button>
                    </Stack>
                  </>
                )}

                {application.staffResponse && (
                  <Typography level="body-sm">
                    {t("appeals.staffResponse", {
                      text: application.staffResponse
                    })}
                  </Typography>
                )}
                {application.reviewedBy && (
                  <Typography level="body-xs" textColor="muted">
                    {t("appeals.decidedBy", {
                      status: t(`appeals.status.${application.status}`),
                      name:
                        application.reviewedBy.globalName ||
                        application.reviewedBy.username
                    })}
                  </Typography>
                )}
              </Paper>
            ))}
          </Stack>

          {hasNextPage && (
            <Button
              color="neutral"
              variant="soft"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
              css={{ alignSelf: "center", marginTop: "0.5rem" }}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
