import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { describeStaffAction } from "@components/Staff/staffActionLabels";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffAction } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/activity")({
  component: StaffActivityRoute
});

const ANY = "any";

const categories = [
  { value: "users", labelKey: "nav.users" },
  { value: "spaces", labelKey: "nav.spaces" },
  { value: "content", labelKey: "activity.contentCategory" },
  { value: "reports", labelKey: "nav.reports" },
  { value: "changelogs", labelKey: "nav.changelogs" },
  { value: "status", labelKey: "nav.status" }
] as const;

const globalActionKeys: Record<string, string> = {
  "user.disable": "auditActions.global.disabled",
  "user.enable": "auditActions.global.enabled",
  "user.delete": "auditActions.global.softDeleted",
  "user.hard_delete": "auditActions.global.hardDeleted",
  "user.force_logout": "auditActions.global.forcedLogout",
  "user.session_revoke": "auditActions.global.revokedSession",
  "user.profile_update": "auditActions.global.updatedProfile",
  "user.warn": "auditActions.global.warned",
  "user.restrict": "auditActions.global.restricted",
  "user.restrict_lift": "auditActions.global.liftedRestriction",
  "space.delete": "auditActions.global.shutDownSpace",
  "space.lockdown": "auditActions.global.lockedDownSpace",
  "space.lockdown_lift": "auditActions.global.liftedSpaceLockdown",
  "space.vanity_update": "auditActions.global.changedSpaceVanity",
  "space.application_reject": "auditActions.global.rejectedApplication",
  "child_safety.purge": "auditActions.global.purgedQuarantine",
  "child_safety.legal_hold": "auditActions.global.placedLegalHold",
  "child_safety.legal_hold_clear": "auditActions.global.clearedLegalHold",
  "child_safety.retry": "auditActions.global.retriedReport",
  "child_safety.link_signal_review": "auditActions.global.reviewedLinkSignal",
  "changelog.publish": "auditActions.global.publishedChangelog",
  "changelog.delete": "auditActions.global.deletedChangelog",
  "status.maintenance_start": "auditActions.global.startedMaintenance",
  "status.maintenance_end": "auditActions.global.endedMaintenance",
  "status.incident_create": "auditActions.global.postedIncident",
  "status.incident_update": "auditActions.global.updatedIncident",
  "status.incident_delete": "auditActions.global.deletedIncident"
};

const formatStaffActionTarget = (
  entry: APIStaffAction,
  t: TFunction<"staff">
) => {
  if (entry.target) {
    return entry.target.globalName || entry.target.username;
  }

  if (entry.action === "user.hard_delete" && entry.reason) {
    const match = entry.reason.match(/^@([^\s(]+)/);
    if (match) return t("activity.removedUserNamed", { name: match[1] });
  }

  return t("activity.removedUser");
};

const describeGlobalAction = (entry: APIStaffAction, t: TFunction<"staff">) => {
  const actor = entry.actor.globalName || entry.actor.username;
  const target = formatStaffActionTarget(entry, t);

  if (globalActionKeys[entry.action]) {
    return t(globalActionKeys[entry.action], { actor, target });
  }

  const flagMatch = entry.action.match(/^user\.flag\.(.+)\.(grant|revoke)$/);
  if (flagMatch) {
    const [, flag, verb] = flagMatch;
    return verb === "grant"
      ? t("auditActions.global.grantedFlag", { actor, flag, target })
      : t("auditActions.global.revokedFlag", { actor, flag, target });
  }

  const spaceFlagMatch = entry.action.match(
    /^space\.flag\.(.+)\.(grant|revoke)$/
  );
  if (spaceFlagMatch) {
    const [, flag, verb] = spaceFlagMatch;
    return verb === "grant"
      ? t("auditActions.global.grantedSpaceFlag", { actor, flag })
      : t("auditActions.global.revokedSpaceFlag", { actor, flag });
  }

  if (/^(nsfw\.|content\.remove_media\.)/.test(entry.action))
    return `${actor} ${describeStaffAction(entry.action, t)}`;

  const takedownMatch = entry.action.match(/^content\.takedown\.(.+)$/);
  if (takedownMatch) {
    return t("auditActions.global.tookDownContent", {
      actor,
      type: takedownMatch[1]
    });
  }

  if (entry.action === "space.delete") {
    return t("auditActions.global.shutDownSpace", { actor });
  }

  if (entry.action === "space.lockdown") {
    return t("auditActions.global.lockedDownSpace", { actor });
  }

  return `${actor} ${entry.action} ${target}`;
};

const getActionSpaceId = (entry: APIStaffAction) =>
  entry.action === "space.delete" ? null : entry.spaceId;

function StaffActivityRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const [actorId, setActorId] = useState<string>(ANY);
  const [category, setCategory] = useState<string>(ANY);

  const effectiveActorId = actorId === ANY ? undefined : actorId;
  const effectiveCategory = category === ANY ? undefined : category;

  const { data: actors = [] } = useQuery({
    queryKey: ["staff-actors"],
    queryFn: async () => {
      const ack = await app.gateway.listStaffActors();
      if (!ack.ok) throw new Error(ack.message);
      return ack.actors;
    }
  });

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["staff-all-actions", effectiveActorId, effectiveCategory],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffActions({
        actorId: effectiveActorId,
        category: effectiveCategory,
        before: pageParam
      });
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

  const openEntry = (entry: APIStaffAction) => {
    const spaceId = getActionSpaceId(entry);
    if (spaceId) {
      navigate({ to: "/staff/spaces/$spaceId", params: { spaceId } });
      return;
    }

    if (entry.target)
      navigate({
        to: "/staff/users/$userId",
        params: { userId: entry.target.id }
      });
  };

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("pages.activity")}
        icon={<ClockCounterClockwiseIcon size={22} weight="fill" />}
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
        <Stack direction="column" spacing={0.75} width="100%" maxWidth={640}>
          <Stack direction="row" spacing={1} mb={1}>
            <Select
              value={actorId}
              onValueChange={(value) => setActorId(String(value))}
            >
              <Option value={ANY}>{t("activity.anyActor")}</Option>
              {actors.map((actor) => (
                <Option key={actor.id} value={actor.id}>
                  {actor.globalName || actor.username}
                </Option>
              ))}
            </Select>
            <Select
              value={category}
              onValueChange={(value) => setCategory(String(value))}
            >
              <Option value={ANY}>{t("activity.anyCategory")}</Option>
              {categories.map(({ value, labelKey }) => (
                <Option key={value} value={value}>
                  {t(labelKey)}
                </Option>
              ))}
            </Select>
          </Stack>

          {isFetching && !isFetchingNextPage && actions.length === 0 && (
            <ListSkeleton
              label={t("home.loading")}
              count={6}
              leading="avatar"
            />
          )}

          {!isFetching && actions.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {error?.message || t("activity.empty")}
            </Typography>
          )}

          {actions.map((entry) => (
            <Paper
              key={entry.id}
              variant="soft"
              borderRadius={10}
              p={1.5}
              boxShadow="none !important"
              direction="row"
              spacing={1.25}
              alignItems="flex-start"
              elevation={embossed ? 1 : 0}
              css={{
                cursor:
                  getActionSpaceId(entry) || entry.target
                    ? "pointer"
                    : undefined
              }}
              onClick={() => openEntry(entry)}
            >
              <ClockCounterClockwiseIcon
                size={16}
                css={{ marginTop: "0.2rem", flexShrink: 0, opacity: 0.6 }}
              />
              <Stack direction="column" spacing={0.1}>
                <Typography level="body-sm">
                  {describeGlobalAction(entry, t)}
                </Typography>
                {entry.reason && (
                  <Typography level="body-xs" textColor="muted">
                    {entry.reason}
                  </Typography>
                )}
                <Typography level="body-xs" textColor="muted">
                  {dayjs(entry.createdAt).format("MMM D, YYYY h:mm A")}
                </Typography>
              </Stack>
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
      </Paper>
    </Stack>
  );
}
