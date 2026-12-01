import { Button } from "@components/Button";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppStore } from "@hooks/useStores";
import { staffToggleableSpaceFlags } from "@mutualzz/bitfield";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { StaffLookupRow } from "./StaffLookupRow";
import { StaffLookupSearch } from "./StaffLookupSearch";
import {
  ANY_FLAG,
  type StaffLookupFilter,
  useDebouncedQuery
} from "./staffLookup";

const QUERY_MAX_LENGTH = 100;

interface Props {
  filter: StaffLookupFilter;
  onFilterChange: (filter: StaffLookupFilter) => void;
}

export const StaffSpaceLookup = ({ filter, onFilterChange }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");

  const query = useDebouncedQuery(filter.query);
  const flag = filter.flag === ANY_FLAG ? undefined : filter.flag;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["staff-spaces", query, flag],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffSpaces({
        query: query || undefined,
        flag,
        before: pageParam
      });
      if (!ack.ok) throw new Error(ack.message);
      return { spaces: ack.spaces, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.spaces[lastPage.spaces.length - 1]?.id
        : undefined
  });

  const spaces = data?.pages.flatMap((page) => page.spaces) ?? [];

  return (
    <>
      <StaffLookupSearch
        description={t("spaces.description")}
        placeholder={t("spaces.searchPlaceholder")}
        maxLength={QUERY_MAX_LENGTH}
        filter={filter}
        flagOptions={staffToggleableSpaceFlags}
        onFilterChange={onFilterChange}
      />

      {isFetching && !isFetchingNextPage && spaces.length === 0 && (
        <Typography level="body-sm" textColor="muted" textAlign="center">
          {t("home.searching")}
        </Typography>
      )}

      {error && !isFetching && (
        <Typography level="body-sm" color="danger" textAlign="center">
          {error.message || t("spaces.loadError")}
        </Typography>
      )}

      {!isFetching && !error && spaces.length === 0 && (
        <Typography level="body-sm" textColor="muted" textAlign="center">
          {t("spaces.empty")}
        </Typography>
      )}

      {spaces.length > 0 && (
        <Stack direction="column" spacing={0.5}>
          {spaces.map((space) => {
            const ownerName = space.owner?.globalName ?? space.owner?.username;

            return (
              <StaffLookupRow
                key={space.id}
                leading={<SpaceIcon space={space} size={36} />}
                primary={space.name}
                primaryDecorator={<SpaceBadge flags={space.flags} />}
                secondary={[
                  ownerName ? t("spaces.ownedBy", { name: ownerName }) : null,
                  tSpace("roles.memberCount", { count: space.memberCount }),
                  space.vanityCode ? `/invite/${space.vanityCode}` : null
                ]
                  .filter(Boolean)
                  .join(" • ")}
                onClick={() =>
                  navigate({
                    to: "/staff/spaces/$spaceId",
                    params: { spaceId: space.id }
                  })
                }
              />
            );
          })}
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
      )}
    </>
  );
};
