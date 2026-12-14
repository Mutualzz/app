import { Button } from "@components/Button";
import { DiscoveryRequirementList } from "@components/Explore/DiscoveryRequirementList";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppStore } from "@hooks/useStores";
import type {
  APIStaffSpaceDiscoveryApplication,
  SpaceDiscoveryStatus
} from "@mutualzz/types";
import { Option, Select, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { CompassIcon } from "@phosphor-icons/react";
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

export const Route = createFileRoute("/_authenticated/staff/discovery")({
  component: observer(StaffDiscoveryRoute)
});

const PAGE_LIMIT = 50;
const QUERY_KEY = "staff-discovery";
const statusValues: SpaceDiscoveryStatus[] = [
  "pending",
  "approved",
  "rejected",
  "delisted",
  "withdrawn"
];

const statusColors: Record<
  SpaceDiscoveryStatus,
  "warning" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  delisted: "danger",
  withdrawn: "neutral"
};

interface DiscoveryPage {
  applications: APIStaffSpaceDiscoveryApplication[];
  hasMore: boolean;
}

type DiscoveryDecision = "approve" | "reject" | "delist";

function StaffDiscoveryRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const embossed = app.settings?.preferEmbossed;

  const [status, setStatus] = useState<SpaceDiscoveryStatus>("pending");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: [QUERY_KEY, status],
    queryFn: ({ pageParam }) =>
      app.rest.get<DiscoveryPage>("/staff/discovery", {
        status,
        ...(pageParam ? { before: pageParam } : {}),
        limit: PAGE_LIMIT
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.applications[lastPage.applications.length - 1]?.id
        : undefined
  });

  const applications = data?.pages.flatMap((page) => page.applications) ?? [];

  const { mutate: decide, isPending: isDeciding } = useMutation({
    mutationKey: ["staff-discovery-decide"],
    mutationFn: ({
      applicationId,
      decision
    }: {
      applicationId: string;
      decision: DiscoveryDecision;
    }) => {
      const reason = reasons[applicationId]?.trim();
      return app.rest.post<APIStaffSpaceDiscoveryApplication>(
        `/staff/discovery/${applicationId}/${decision}`,
        reason ? { reason } : {}
      );
    },
    onSuccess: (_application, { applicationId }) => {
      setReasons((previous) => {
        const next = { ...previous };
        delete next[applicationId];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
    },
    onError: (exception) => toast.error(exception.message)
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
        title={t("nav.discovery")}
        icon={<CompassIcon size={22} weight="fill" />}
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
          <Typography level="body-sm" textColor="muted">
            {t("discovery.notice")}
          </Typography>

          <Select
            value={status}
            onValueChange={(value) => setStatus(value as SpaceDiscoveryStatus)}
          >
            {statusValues.map((value) => (
              <Option key={value} value={value}>
                {t(`discovery.status.${value}`)}
              </Option>
            ))}
          </Select>

          {isFetching && applications.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={3} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error.message}
            </Typography>
          )}

          {!isFetching && !error && applications.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {t("discovery.empty")}
            </Typography>
          )}

          <Stack direction="column" spacing={0.75}>
            {applications.map((application) => {
              const reason = reasons[application.id] ?? "";
              const setReason = (value: string) =>
                setReasons((previous) => ({
                  ...previous,
                  [application.id]: value
                }));
              const traits = application.space.traits ?? [];

              return (
                <Paper
                  key={application.id}
                  variant="soft"
                  borderRadius={10}
                  p={1.5}
                  boxShadow="none !important"
                  direction="column"
                  spacing={1.25}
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
                        <Stack
                          direction="row"
                          spacing={0.75}
                          alignItems="center"
                        >
                          <Typography fontWeight={600}>
                            {application.space.name}
                          </Typography>
                          <SpaceBadge flags={application.space.flags} />
                          {application.space.nsfw && (
                            <Typography
                              level="body-xs"
                              fontWeight="bold"
                              color="danger"
                            >
                              {tSpace("explore.nsfw")}
                            </Typography>
                          )}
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
                      {t(`discovery.status.${application.status}`)}
                    </Typography>
                  </Stack>

                  {application.space.description && (
                    <Typography level="body-sm" textColor="muted">
                      {application.space.description}
                    </Typography>
                  )}

                  {traits.length > 0 && (
                    <Stack direction="row" flexWrap="wrap" spacing={0.75}>
                      {traits.map((trait) => (
                        <SpaceTraitPill key={trait.text} trait={trait} />
                      ))}
                    </Stack>
                  )}

                  <Typography
                    level="body-sm"
                    css={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere"
                    }}
                  >
                    {application.pitch}
                  </Typography>

                  <DiscoveryRequirementList
                    requirements={application.requirements}
                  />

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

                  {(application.status === "pending" ||
                    application.status === "approved") && (
                    <>
                      <Textarea
                        value={reason}
                        maxLength={500}
                        rows={2}
                        placeholder={
                          application.status === "approved"
                            ? t("discovery.delistPlaceholder")
                            : t("appeals.responsePlaceholder")
                        }
                        onChange={(event) => setReason(event.target.value)}
                      />
                      <Stack direction="row" spacing={1}>
                        {application.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              color="success"
                              variant="soft"
                              disabled={isDeciding}
                              onClick={() =>
                                decide({
                                  applicationId: application.id,
                                  decision: "approve"
                                })
                              }
                            >
                              {t("discovery.approve")}
                            </Button>
                            <Button
                              size="sm"
                              color="danger"
                              variant="soft"
                              disabled={isDeciding}
                              onClick={() =>
                                decide({
                                  applicationId: application.id,
                                  decision: "reject"
                                })
                              }
                            >
                              {t("appeals.reject")}
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            color="danger"
                            variant="soft"
                            disabled={isDeciding || reason.trim().length === 0}
                            onClick={() =>
                              decide({
                                applicationId: application.id,
                                decision: "delist"
                              })
                            }
                          >
                            {t("discovery.delist")}
                          </Button>
                        )}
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
                        status: t(`discovery.status.${application.status}`),
                        name:
                          application.reviewedBy.globalName ||
                          application.reviewedBy.username
                      })}
                    </Typography>
                  )}
                </Paper>
              );
            })}
          </Stack>

          {hasNextPage && (
            <Button
              color="neutral"
              variant="soft"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
              css={{ alignSelf: "center" }}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
