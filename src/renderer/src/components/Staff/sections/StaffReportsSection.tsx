import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import {
  staffReportReasonKeys,
  staffReportStatusColors
} from "@components/Staff/staffReportLabels";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

interface Props {
  target: { userId: string } | { spaceId: string };
}

export const StaffReportsSection = ({ target }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["staff-target-reports", target],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffReports(target, pageParam);
      if (!ack.ok) throw new Error(ack.message);
      return { reports: ack.reports, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.reports[lastPage.reports.length - 1]?.id
        : undefined
  });

  const reports = data?.pages.flatMap((page) => page.reports) ?? [];

  if (isFetching && reports.length === 0)
    return <ListSkeleton label={t("home.loading")} count={4} />;

  if (reports.length === 0)
    return (
      <Typography level="body-sm" textColor="muted">
        {error?.message || t("report.empty")}
      </Typography>
    );

  return (
    <Stack direction="column" spacing={0.75} maxWidth={560}>
      {reports.map((report) => (
        <Paper
          key={report.id}
          variant="soft"
          borderRadius={10}
          p={1.5}
          boxShadow="none !important"
          direction="column"
          spacing={0.75}
          elevation={app.settings?.preferEmbossed ? 1 : 0}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="flex-start"
          >
            <Stack direction="column" spacing={0.1}>
              <Typography level="body-sm">
                <b>
                  {tCommon(
                    staffReportReasonKeys[report.reason] ?? report.reason
                  )}
                </b>{" "}
                ·{" "}
                {t(
                  `report.targetTypes.${report.targetType}` as "report.targetTypes.message"
                )}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("report.reportedBy", {
                  name: report.reporter.globalName || report.reporter.username
                })}
                {" · "}
                {dayjs(report.createdAt).format("MMM D, YYYY h:mm A")}
              </Typography>
            </Stack>
            <Typography
              level="body-xs"
              fontWeight={700}
              color={staffReportStatusColors[report.status] ?? "neutral"}
              css={{ textTransform: "uppercase" }}
            >
              {t(`report.status.${report.status}` as "report.status.pending")}
            </Typography>
          </Stack>

          {report.description && (
            <Typography
              level="body-sm"
              css={{ opacity: 0.85, overflowWrap: "anywhere" }}
            >
              {report.description}
            </Typography>
          )}

          <Button
            size="sm"
            color="neutral"
            variant="soft"
            css={{ alignSelf: "flex-start" }}
            onClick={() =>
              navigate({
                to: "/staff/reports/$reportId",
                params: { reportId: report.id }
              })
            }
          >
            {t("report.viewDetails")}
          </Button>
        </Paper>
      ))}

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
  );
};
