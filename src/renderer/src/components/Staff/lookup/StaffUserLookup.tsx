import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { userFlags } from "@mutualzz/bitfield";
import type { APIUser } from "@mutualzz/types";
import { Avatar, Stack, Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  buildProfileAvatarUrl,
  getUserDisplayName
} from "@utils/profileRoute.utils";
import { useTranslation } from "react-i18next";
import { StaffLookupRow } from "./StaffLookupRow";
import { StaffLookupSearch } from "./StaffLookupSearch";
import {
  ANY_FLAG,
  type StaffLookupFilter,
  useDebouncedQuery
} from "./staffLookup";

const UNVERIFIED_FLAG = "Unverified";
const flagOptions = [UNVERIFIED_FLAG, ...Object.keys(userFlags)];
const PAGE_LIMIT = 25;
const QUERY_MAX_LENGTH = 64;

interface Props {
  filter: StaffLookupFilter;
  onFilterChange: (filter: StaffLookupFilter) => void;
}

export const StaffUserLookup = ({ filter, onFilterChange }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");

  const query = useDebouncedQuery(filter.query);
  const flag = filter.flag === ANY_FLAG ? undefined : filter.flag;
  const isSnowflake = /^\d{5,}$/.test(query);

  const { data, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["staff-user-search", query, flag],
      queryFn: ({ pageParam }) =>
        app.rest.get<APIUser[]>("/staff/users", {
          ...(query ? { query } : {}),
          ...(flag ? { flag } : {}),
          ...(pageParam ? { after: pageParam } : {}),
          limit: PAGE_LIMIT
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].username
          : undefined,
      enabled: !!query || !!flag
    });

  const results = data?.pages.flat() ?? [];

  const goToUser = (userId: string) =>
    navigate({ to: "/staff/users/$userId", params: { userId } });

  return (
    <>
      <StaffLookupSearch
        description={t("home.findUserDescription")}
        placeholder={t("home.searchPlaceholder")}
        maxLength={QUERY_MAX_LENGTH}
        filter={filter}
        flagOptions={flagOptions}
        onFilterChange={onFilterChange}
        onSubmit={() => {
          if (isSnowflake) goToUser(query);
        }}
      />

      {isFetching && !isFetchingNextPage && (
        <Typography level="body-sm" textColor="muted" textAlign="center">
          {t("home.searching")}
        </Typography>
      )}

      {!isFetching &&
        (query || flag) &&
        results.length === 0 &&
        !isSnowflake && (
          <Typography level="body-sm" textColor="muted" textAlign="center">
            {t("home.noUsers")}
          </Typography>
        )}

      {(isSnowflake || results.length > 0) && (
        <Stack direction="column" spacing={0.5}>
          {isSnowflake && (
            <StaffLookupRow
              leading={
                <Paper
                  variant="soft"
                  color="primary"
                  borderRadius="50%"
                  width={36}
                  height={36}
                  justifyContent="center"
                  alignItems="center"
                >
                  <MagnifyingGlassIcon size={16} />
                </Paper>
              }
              primary={t("home.goToUserId", { id: query })}
              secondary={t("home.exactIdLookup")}
              onClick={() => goToUser(query)}
            />
          )}
          {results.map((user) => (
            <StaffLookupRow
              key={user.id}
              leading={<Avatar src={buildProfileAvatarUrl(user)} size={36} />}
              primary={getUserDisplayName(user)}
              secondary={`@${user.username}`}
              onClick={() => goToUser(user.id)}
            />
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
      )}
    </>
  );
};
