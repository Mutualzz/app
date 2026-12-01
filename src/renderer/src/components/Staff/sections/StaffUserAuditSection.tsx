import { Button } from "@components/Button";
import { StaffActionCard } from "@components/Staff/StaffActionCard";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffAction } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

interface Props {
  userId: string;
}

const PAGE_LIMIT = 50;

export const StaffUserAuditSection = ({ userId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");

  const { data, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["staff-actions", userId],
      queryFn: ({ pageParam }) =>
        app.rest.get<APIStaffAction[]>(`/staff/users/${userId}/actions`, {
          ...(pageParam ? { before: pageParam } : {}),
          limit: PAGE_LIMIT
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].id
          : undefined
    });

  const actions = data?.pages.flat() ?? [];

  if (!isFetching && actions.length === 0) {
    return (
      <Typography level="body-sm" textColor="muted">
        {t("user.audit.empty")}
      </Typography>
    );
  }

  return (
    <Stack direction="column" spacing={0.75} maxWidth={560}>
      {actions.map((entry) => (
        <StaffActionCard key={entry.id} entry={entry} />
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
