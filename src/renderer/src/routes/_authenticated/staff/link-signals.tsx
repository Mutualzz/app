import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import {
  LINK_SIGNALS_KEY,
  LinkSignalCard
} from "@components/Staff/linkSignals/LinkSignalCard";
import { useAppStore } from "@hooks/useStores";
import type { APILinkSignal, LinkSignalSubjectType } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { LinkBreakIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/link-signals")({
  component: StaffLinkSignalsRoute
});

const PAGE_LIMIT = 50;
const subjectTypes: LinkSignalSubjectType[] = ["space", "user"];

function StaffLinkSignalsRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const [subjectType, setSubjectType] =
    useState<LinkSignalSubjectType>("space");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: [...LINK_SIGNALS_KEY, "list", subjectType],
    queryFn: ({ pageParam }) =>
      app.rest.get<APILinkSignal[]>("/staff/child-safety/link-signals", {
        type: subjectType,
        offset: pageParam,
        limit: PAGE_LIMIT
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_LIMIT ? pages.length * PAGE_LIMIT : undefined
  });

  const signals = data?.pages.flat() ?? [];

  const openSubject = (signal: APILinkSignal) =>
    signal.subjectType === "space"
      ? navigate({
          to: "/staff/spaces/$spaceId",
          params: { spaceId: signal.subjectId }
        })
      : navigate({
          to: "/staff/users/$userId",
          params: { userId: signal.subjectId }
        });

  const subjectHeader = (signal: APILinkSignal) => {
    if (signal.subjectType === "space")
      return (
        <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
          {signal.space && <SpaceIcon space={signal.space} size={24} />}
          <Typography level="body-sm" fontWeight={700}>
            {signal.space?.name ?? t("linkSignals.deletedSpace")}
          </Typography>
          {signal.space?.lockedDown && (
            <Typography level="body-xs" fontWeight={700} color="warning">
              {t("childSafety.lockedDown")}
            </Typography>
          )}
        </Stack>
      );

    return (
      <Typography level="body-sm" fontWeight={700}>
        {signal.user
          ? signal.user.globalName || signal.user.username
          : t("linkSignals.deletedUser")}
      </Typography>
    );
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
        title={t("nav.linkSignals")}
        icon={<LinkBreakIcon size={22} weight="bold" />}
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
            {t("linkSignals.notice")}
          </Typography>

          <Select
            value={subjectType}
            onValueChange={(value) =>
              setSubjectType(value as LinkSignalSubjectType)
            }
          >
            {subjectTypes.map((value) => (
              <Option key={value} value={value}>
                {t(
                  value === "space" ? "linkSignals.spaces" : "linkSignals.users"
                )}
              </Option>
            ))}
          </Select>

          {isFetching && signals.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={2} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("linkSignals.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && signals.length === 0 && (
            <Typography level="body-sm" textColor="muted" textAlign="center">
              {t("linkSignals.empty")}
            </Typography>
          )}

          <Stack direction="column" spacing={0.75}>
            {signals.map((signal) => (
              <LinkSignalCard
                key={`${signal.subjectType}-${signal.subjectId}`}
                signal={signal}
                header={subjectHeader(signal)}
                onOpen={() => openSubject(signal)}
              />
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
