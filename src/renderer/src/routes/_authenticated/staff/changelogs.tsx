import { Button } from "@components/Button";
import { ALL_CHANGELOG_PLATFORMS } from "@components/Changelog/changelogPlatform";
import { ChangelogRow } from "@components/Changelog/ChangelogRow";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffChangelogComposer } from "@components/Staff/changelogs/StaffChangelogComposer";
import { StaffChangelogView } from "@components/Staff/changelogs/StaffChangelogView";
import { useChangelogDraft } from "@components/Staff/changelogs/useChangelogDraft";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { TicketSplitView } from "@components/Support/TicketSplitView";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog, Snowflake } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { NewspaperIcon, PlusIcon } from "@phosphor-icons/react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/changelogs")({
  component: observer(StaffChangelogsRoute)
});

const PAGE_LIMIT = 25;
const COMPOSE = "new";
const STAFF_CHANGELOGS_KEY = ["staff-changelogs"];

function StaffChangelogsRoute() {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const { theme } = useTheme();
  const isDeveloper = !!app.account?.isDeveloper;
  const draftState = useChangelogDraft();
  const [selectedId, setSelectedId] = useState<Snowflake | null>(COMPOSE);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: STAFF_CHANGELOGS_KEY,
      queryFn: ({ pageParam }) =>
        app.rest.get<APIChangelog[]>("/staff/changelogs", {
          ...(pageParam ? { before: pageParam } : {}),
          limit: PAGE_LIMIT
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].id
          : undefined,
      enabled: isDeveloper
    });

  if (!isDeveloper) {
    return <Navigate to="/staff" replace />;
  }

  const changelogs = data?.pages.flat() ?? [];
  const selectedChangelog = changelogs.find(
    (changelog) => changelog.id === selectedId
  );
  const isComposing = selectedId === COMPOSE;

  const refreshList = () =>
    queryClient.invalidateQueries({ queryKey: STAFF_CHANGELOGS_KEY });

  const list = (
    <Stack
      direction="column"
      flex={1}
      minHeight={0}
      overflow="auto"
      p={2.5}
      gap={0.5}
    >
      <Button
        variant={isComposing ? "solid" : "soft"}
        color="primary"
        startDecorator={<PlusIcon weight="bold" />}
        onClick={() => setSelectedId(COMPOSE)}
        css={{ flexShrink: 0, marginBottom: theme.spacing(2) }}
      >
        {t("changelogs.new")}
      </Button>

      {isLoading && (
        <ListSkeleton
          label={t("home.loading")}
          count={5}
          leading="icon"
          lines={2}
        />
      )}

      {!isLoading && changelogs.length === 0 && (
        <Typography
          level="body-sm"
          textColor="muted"
          textAlign="center"
          css={{ padding: `${theme.spacing(6)} ${theme.spacing(3)}` }}
        >
          {t("changelogs.empty")}
        </Typography>
      )}

      {changelogs.map((changelog) => (
        <ChangelogRow
          key={changelog.id}
          changelog={changelog}
          active={changelog.id === selectedId}
          platforms={ALL_CHANGELOG_PLATFORMS}
          onClick={() => setSelectedId(changelog.id)}
        />
      ))}

      {hasNextPage && (
        <Button
          size="sm"
          variant="soft"
          color="neutral"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
          css={{
            alignSelf: "center",
            marginTop: theme.spacing(2),
            flexShrink: 0
          }}
        >
          {isFetchingNextPage ? t("working") : t("home.loadMore")}
        </Button>
      )}
    </Stack>
  );

  const detail = isComposing ? (
    <StaffChangelogComposer
      draftState={draftState}
      onBack={() => setSelectedId(null)}
      onPublished={(changelog) => {
        setSelectedId(changelog.id);
        void refreshList();
      }}
    />
  ) : selectedChangelog ? (
    <StaffChangelogView
      changelog={selectedChangelog}
      onBack={() => setSelectedId(null)}
      onDeleted={() => {
        setSelectedId(COMPOSE);
        void refreshList();
      }}
    />
  ) : null;

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="hidden"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("pages.changelogs")}
        icon={<NewspaperIcon size={22} weight="fill" />}
      />
      <Paper
        flex={1}
        direction="column"
        width="100%"
        minHeight={0}
        overflow="hidden"
        elevation={app.settings?.preferEmbossed ? 2 : 0}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <TicketSplitView showDetail={!!detail} list={list} detail={detail} />
      </Paper>
    </Stack>
  );
}
