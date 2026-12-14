import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { ChildSafetyBadges } from "@components/Staff/childSafety/ChildSafetyBadges";
import { useAppStore } from "@hooks/useStores";
import type { APIChildSafetyIncident } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { ShieldWarningIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/child-safety/")({
  component: StaffChildSafetyRoute
});

const PAGE_LIMIT = 50;
const ANY = "any";
const statusValues = ["pending", "submitted", "failed"] as const;

function StaffChildSafetyRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const [status, setStatus] = useState<string>(ANY);
  const effectiveStatus = status === ANY ? undefined : status;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["staff-child-safety", effectiveStatus],
    queryFn: ({ pageParam }) =>
      app.rest.get<APIChildSafetyIncident[]>("/staff/child-safety", {
        ...(effectiveStatus ? { status: effectiveStatus } : {}),
        ...(pageParam ? { before: pageParam } : {}),
        limit: PAGE_LIMIT
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === PAGE_LIMIT
        ? lastPage[lastPage.length - 1].id
        : undefined
  });

  const incidents = data?.pages.flat() ?? [];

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
          <Typography level="body-sm" textColor="muted">
            {t("childSafety.metadataNotice")}
          </Typography>

          <Select
            value={status}
            onValueChange={(value) => setStatus(String(value))}
          >
            <Option value={ANY}>{t("childSafety.anyStatus")}</Option>
            {statusValues.map((value) => (
              <Option key={value} value={value}>
                {t(`childSafety.status.${value}`)}
              </Option>
            ))}
          </Select>

          {isFetching && incidents.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={2} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("childSafety.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && incidents.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {t("childSafety.empty")}
            </Typography>
          )}

          <Stack direction="column" spacing={0.75}>
            {incidents.map((incident) => (
              <Paper
                key={incident.id}
                variant="soft"
                borderRadius={10}
                p={1.5}
                boxShadow="none !important"
                direction="column"
                spacing={0.5}
                elevation={embossed ? 1 : 0}
                css={{ cursor: "pointer" }}
                onClick={() =>
                  navigate({
                    to: "/staff/child-safety/$incidentId",
                    params: { incidentId: incident.id }
                  })
                }
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={1}
                >
                  <Stack direction="column" spacing={0.1}>
                    <Typography level="body-sm">
                      <b>
                        {incident.user?.globalName ||
                          incident.user?.username ||
                          incident.userId}
                      </b>
                      {" · "}
                      {t("childSafety.incidentTitle", { id: incident.id })}
                    </Typography>
                    <Typography level="body-xs" textColor="muted">
                      {dayjs(incident.uploadedAt).format("MMM D, YYYY h:mm A")}
                      {" · "}
                      {incident.mimeType}
                      {" · "}
                      {incident.route}
                    </Typography>
                  </Stack>
                  <ChildSafetyBadges incident={incident} />
                </Stack>
              </Paper>
            ))}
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
