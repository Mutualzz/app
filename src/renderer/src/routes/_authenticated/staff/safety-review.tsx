import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import {
  SAFETY_REVIEW_QUERY_KEY,
  SafetyReviewCard
} from "@components/Staff/safetyReview/SafetyReviewCard";
import { useAppStore } from "@hooks/useStores";
import type { APISafetyReviewItem } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { ShieldCheckIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/safety-review")({
  component: StaffSafetyReviewRoute
});

const PAGE_LIMIT = 50;
const queues = ["review", "failed", "removed", "cleared", "confirmed"] as const;
type Queue = (typeof queues)[number];

function StaffSafetyReviewRoute() {
  const app = useAppStore();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;
  const [queue, setQueue] = useState<Queue>("review");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: [...SAFETY_REVIEW_QUERY_KEY, queue],
    queryFn: ({ pageParam }) =>
      app.rest.get<APISafetyReviewItem[]>("/staff/safety-review", {
        status: queue,
        ...(pageParam ? { before: pageParam } : {}),
        limit: PAGE_LIMIT
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === PAGE_LIMIT
        ? lastPage[lastPage.length - 1].id
        : undefined
  });

  const items = data?.pages.flat() ?? [];

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("nav.safetyReview")}
        icon={<ShieldCheckIcon size={22} weight="fill" />}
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
            {t("safetyReview.notice")}
          </Typography>

          <Select
            value={queue}
            onValueChange={(value) => setQueue(value as Queue)}
          >
            {queues.map((value) => (
              <Option key={value} value={value}>
                {t(`safetyReview.status.${value}`)}
              </Option>
            ))}
          </Select>

          {isFetching && items.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={3} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("safetyReview.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && items.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {t("safetyReview.empty")}
            </Typography>
          )}

          <Stack direction="column" spacing={0.75}>
            {items.map((item) => (
              <SafetyReviewCard key={item.id} item={item} />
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
