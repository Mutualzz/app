import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { StaffActionCard } from "@components/Staff/StaffActionCard";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

interface Props {
  spaceId: string;
}

export const StaffSpaceAuditSection = ({ spaceId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["staff-space-actions", spaceId],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffSpaceActions(spaceId, pageParam);
      if (!ack.ok) throw new Error(ack.message);
      return { actions: ack.actions, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.actions[lastPage.actions.length - 1]?.id
        : undefined
  });

  const actions = data?.pages.flatMap((page) => page.actions) ?? [];

  if (isFetching && actions.length === 0)
    return <ListSkeleton label={t("home.loading")} count={4} />;

  if (actions.length === 0)
    return (
      <Typography level="body-sm" textColor="muted">
        {error?.message || t("user.audit.empty")}
      </Typography>
    );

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
