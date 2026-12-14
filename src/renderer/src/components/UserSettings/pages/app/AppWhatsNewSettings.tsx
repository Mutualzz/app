import { Button } from "@components/Button";
import { ChangelogDetail } from "@components/Changelog/ChangelogDetail";
import { ChangelogCopyLinkButton } from "@components/Changelog/ChangelogCopyLinkButton";
import { CHANGELOG_PLATFORM } from "@components/Changelog/changelogPlatform";
import { ChangelogRow } from "@components/Changelog/ChangelogRow";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import {
  TicketSplitView,
  useIsTicketViewNarrow
} from "@components/Support/TicketSplitView";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog, Snowflake } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useChangelog } from "@components/Changelog/useChangelog";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { use, useState } from "react";
import { useTranslation } from "react-i18next";
import { WhatsNewTargetContext } from "../../WhatsNewTarget.context";

const PAGE_LIMIT = 25;

export const AppWhatsNewSettings = observer(() => {
  const app = useAppStore();
  const linkedChangelogId = use(WhatsNewTargetContext);
  const { t } = useTranslation(["settings", "common"]);
  const { theme } = useTheme();
  const narrow = useIsTicketViewNarrow();
  const version = app.versions.app;

  const [seenWatermark] = useState(
    () => app.settings?.lastSeenChangelogId ?? null
  );
  const [selectedId, setSelectedId] = useState<Snowflake | null>(
    linkedChangelogId ?? null
  );

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["changelogs", CHANGELOG_PLATFORM, version],
      queryFn: ({ pageParam }) =>
        app.rest.get<APIChangelog[]>("/changelogs", {
          platform: CHANGELOG_PLATFORM,
          version,
          limit: PAGE_LIMIT,
          ...(pageParam ? { before: pageParam } : {})
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].id
          : undefined,
      enabled: !!version
    });

  const changelogs = data?.pages.flat() ?? [];
  const selectedInList = changelogs.some(
    (changelog) => changelog.id === selectedId
  );
  const selected = useChangelog(selectedId, !isLoading && !selectedInList);
  const usableSelectedId = selected.isError ? null : selectedId;
  const activeId = usableSelectedId ?? (narrow ? null : changelogs[0]?.id);
  const activeChangelog =
    changelogs.find((changelog) => changelog.id === activeId) ??
    (selected.data?.id === activeId ? selected.data : undefined);

  const isNew = (changelog: APIChangelog) =>
    seenWatermark !== null && BigInt(changelog.id) > BigInt(seenWatermark);

  const list = (
    <Stack
      direction="column"
      flex={1}
      minHeight={0}
      overflow="auto"
      p={2.5}
      gap={0.5}
    >
      {isLoading && (
        <ListSkeleton
          label={t("whatsNew.loading")}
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
          {t("whatsNew.empty")}
        </Typography>
      )}

      {changelogs.map((changelog) => (
        <ChangelogRow
          key={changelog.id}
          changelog={changelog}
          active={changelog.id === activeId}
          newLabel={isNew(changelog) ? t("whatsNew.new") : undefined}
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
          {isFetchingNextPage ? t("whatsNew.loading") : t("whatsNew.loadMore")}
        </Button>
      )}
    </Stack>
  );

  const detail = activeChangelog ? (
    <Stack
      direction="column"
      flex={1}
      minHeight={0}
      overflow="auto"
      alignItems="center"
      p={5}
      gap={3}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        width="100%"
        maxWidth={720}
      >
        {narrow ? (
          <Tooltip content={t("common:back")}>
            <IconButton
              size="sm"
              aria-label={t("common:back")}
              onClick={() => setSelectedId(null)}
            >
              <ArrowLeftIcon />
            </IconButton>
          </Tooltip>
        ) : (
          <span />
        )}
        <ChangelogCopyLinkButton changelogId={activeChangelog.id} />
      </Stack>
      <Paper
        p={0}
        overflow="hidden"
        maxWidth={720}
        width="100%"
        direction="column"
        borderRadius={20}
        elevation={app.settings?.preferEmbossed ? 2 : 1}
        color="neutral"
        css={{ flexShrink: 0 }}
      >
        <ChangelogDetail key={activeChangelog.id} changelog={activeChangelog} />
      </Paper>
    </Stack>
  ) : null;

  return (
    <TicketSplitView list={list} detail={detail} showDetail={!!activeId} />
  );
});
