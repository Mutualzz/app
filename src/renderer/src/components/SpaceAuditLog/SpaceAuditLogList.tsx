import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import {
  spaceAuditLogActions,
  type APISpaceAuditLogPage,
  type APIUser,
  type SpaceAuditLogAction
} from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceAuditLogEntry } from "./SpaceAuditLogEntry";
import { userLabel } from "./spaceAuditLogLabels";

interface Props {
  spaceId: string;
}

const ALL = "all";

export const SpaceAuditLogList = observer(({ spaceId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const space = app.spaces.get(spaceId);

  const [userFilter, setUserFilter] = useState<string>(ALL);
  const [actionFilter, setActionFilter] = useState<string>(ALL);
  const [knownActors, setKnownActors] = useState<Map<string, APIUser>>(
    () => new Map()
  );

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["space-audit-log", spaceId, userFilter, actionFilter],
    queryFn: async ({ pageParam }) => {
      const query: Record<string, string> = {};
      if (pageParam) query.before = pageParam;
      if (userFilter !== ALL) query.userId = userFilter;
      if (actionFilter !== ALL) query.action = actionFilter;

      return app.rest.get<APISpaceAuditLogPage>(
        `/spaces/${spaceId}/audit-log`,
        query
      );
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.entries[lastPage.entries.length - 1]?.id
        : undefined
  });

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  const users = useMemo(() => {
    const map = new Map<string, APIUser>();
    for (const page of data?.pages ?? [])
      for (const user of page.users) map.set(user.id, user);
    return map;
  }, [data]);

  useEffect(() => {
    setKnownActors((previous) => {
      const next = new Map(previous);
      let changed = false;
      for (const page of data?.pages ?? [])
        for (const entry of page.entries) {
          if (!entry.actorId || next.has(entry.actorId)) continue;
          const actor = page.users.find((user) => user.id === entry.actorId);
          if (!actor) continue;
          next.set(actor.id, actor);
          changed = true;
        }
      return changed ? next : previous;
    });
  }, [data]);

  const actorOptions = [...knownActors.values()].sort((first, second) =>
    (userLabel(first) ?? "").localeCompare(userLabel(second) ?? "")
  );

  const filtered = userFilter !== ALL || actionFilter !== ALL;

  return (
    <Stack direction="column" spacing={1.5}>
      <Stack direction="row" spacing={1.25} flexWrap="wrap">
        <Stack direction="column" spacing={0.5} flex={1} minWidth={200}>
          <Typography level="body-xs" fontWeight={600} textColor="muted">
            {t("auditLog.filterMember")}
          </Typography>
          <Select
            value={userFilter}
            onValueChange={(value) => setUserFilter(String(value))}
          >
            <Option value={ALL}>{t("auditLog.allMembers")}</Option>
            {actorOptions.map((actor) => (
              <Option key={actor.id} value={actor.id}>
                {userLabel(actor)}
              </Option>
            ))}
          </Select>
        </Stack>
        <Stack direction="column" spacing={0.5} flex={1} minWidth={200}>
          <Typography level="body-xs" fontWeight={600} textColor="muted">
            {t("auditLog.filterAction")}
          </Typography>
          <Select
            value={actionFilter}
            onValueChange={(value) => setActionFilter(String(value))}
          >
            <Option value={ALL}>{t("auditLog.allActions")}</Option>
            {spaceAuditLogActions.map((action: SpaceAuditLogAction) => (
              <Option key={action} value={action}>
                {t(`auditLog.actionNames.${action}`)}
              </Option>
            ))}
          </Select>
        </Stack>
      </Stack>

      {isFetching && entries.length === 0 && (
        <ListSkeleton label={t("auditLog.loading")} count={4} />
      )}

      {!isFetching && entries.length === 0 && (
        <Stack justifyContent="center" alignItems="center" py={8}>
          <Typography textAlign="center" textColor="muted">
            {error
              ? t("auditLog.error")
              : filtered
                ? t("auditLog.emptyFiltered")
                : t("auditLog.empty")}
          </Typography>
        </Stack>
      )}

      {entries.length > 0 && (
        <Stack direction="column" spacing={0.75}>
          {entries.map((entry) => (
            <SpaceAuditLogEntry
              key={entry.id}
              entry={entry}
              space={space}
              users={users}
            />
          ))}
        </Stack>
      )}

      {hasNextPage && (
        <Button
          color="neutral"
          variant="soft"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
          css={{ alignSelf: "center" }}
        >
          {isFetchingNextPage ? t("auditLog.loading") : t("auditLog.loadMore")}
        </Button>
      )}
    </Stack>
  );
});
