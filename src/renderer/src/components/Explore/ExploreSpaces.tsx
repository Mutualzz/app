import { Button } from "@components/Button";
import { ExploreSpaceCard } from "@components/Explore/ExploreSpaceCard";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { useSpaceLanguageOptions } from "@components/SpaceSettings/pages/general/profile/SpaceLanguageField";
import { useDebouncedQuery } from "@components/Staff/lookup/staffLookup";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import type { APIDiscoverableSpacesPage, APISpaceTrait } from "@mutualzz/types";
import {
  Input,
  Option,
  Select,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { formatColor } from "@mutualzz/ui-core";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { findOfficialGameById } from "@renderer/presence/remoteGameCatalog";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const PAGE_SIZE = 24;
const ANY_LANGUAGE = "any";
const sorts = ["members", "online", "newest"] as const;
type ExploreSort = (typeof sorts)[number];

interface Props {
  featured?: boolean;
}

export const ExploreSpaces = observer(({ featured = false }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ExploreSort>("members");
  const [locale, setLocale] = useState<string | null>(null);
  const [trait, setTrait] = useState<APISpaceTrait | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedQuery(search.trim());
  const languageOptions = useSpaceLanguageOptions(null);

  const filters = {
    query: debouncedSearch || undefined,
    sort,
    locale: locale ?? undefined,
    trait: trait?.text,
    gameId: gameId ?? undefined,
    featured: featured ? "true" : undefined
  };

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ["explore-spaces", filters],
    queryFn: ({ pageParam }) =>
      app.rest.get<APIDiscoverableSpacesPage>("/discovery/spaces", {
        ...Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== undefined)
        ),
        offset: pageParam,
        limit: PAGE_SIZE
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce(
        (total, page) => total + page.spaces.length,
        0
      );
      return loaded < lastPage.total && lastPage.spaces.length > 0
        ? loaded
        : undefined;
    }
  });

  const spaces = data?.pages.flatMap((page) => page.spaces) ?? [];
  const hasFilters = !!(debouncedSearch || locale || trait || gameId);
  const chipBackground = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });

  return (
    <Stack
      direction="column"
      width="100%"
      height="100%"
      overflow="auto"
      alignItems="center"
      px={{ xs: 2, sm: 4 }}
      py={{ xs: 2, sm: 4 }}
    >
      <Stack direction="column" spacing={2.5} width="100%" maxWidth={1200}>
        <Stack direction="column" spacing={0.5}>
          <Typography level="h5" fontWeight="bold">
            {featured ? t("explore.featuredTitle") : t("explore.title")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {featured
              ? t("explore.featuredDescription")
              : t("explore.description")}
          </Typography>
        </Stack>

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          alignItems={{ xs: "stretch", md: "center" }}
        >
          <Input
            fullWidth
            type="text"
            value={search}
            startDecorator={<MagnifyingGlassIcon />}
            aria-label={t("explore.search")}
            placeholder={t("explore.search")}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Stack direction="row" spacing={1.5} flexShrink={0}>
            <Select
              css={{ width: 180 }}
              color="neutral"
              variant="outlined"
              aria-label={t("explore.sortLabel")}
              value={sort}
              onValueChange={(value) => setSort(value as ExploreSort)}
            >
              {sorts.map((value) => (
                <Option key={value} value={value}>
                  {t(`explore.sort.${value}`)}
                </Option>
              ))}
            </Select>
            <Select
              css={{ width: 200 }}
              color="neutral"
              variant="outlined"
              aria-label={t("explore.languageLabel")}
              value={locale ?? ANY_LANGUAGE}
              onValueChange={(value) => {
                if (typeof value !== "string") return;
                setLocale(value === ANY_LANGUAGE ? null : value);
              }}
            >
              <Option value={ANY_LANGUAGE}>{t("explore.anyLanguage")}</Option>
              {languageOptions.map((option) => (
                <Option key={option.code} value={option.code}>
                  {option.name}
                </Option>
              ))}
            </Select>
          </Stack>
        </Stack>

        {(trait || gameId) && (
          <Stack
            direction="row"
            flexWrap="wrap"
            spacing={1}
            alignItems="center"
          >
            {trait && (
              <SpaceTraitPill
                trait={trait}
                endDecorator={
                  <IconButton
                    size="sm"
                    aria-label={t("explore.clearFilter")}
                    onClick={() => setTrait(null)}
                  >
                    <XIcon />
                  </IconButton>
                }
              />
            )}
            {gameId && (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                borderRadius={9999}
                py={0.5}
                pl={0.5}
                pr={0.75}
                css={{ backgroundColor: chipBackground }}
              >
                <SpaceGameIcon gameId={gameId} size={22} />
                <Typography level="body-sm" fontWeight={500}>
                  {findOfficialGameById(gameId)?.name ?? gameId}
                </Typography>
                <IconButton
                  size="sm"
                  aria-label={t("explore.clearFilter")}
                  onClick={() => setGameId(null)}
                >
                  <XIcon />
                </IconButton>
              </Stack>
            )}
          </Stack>
        )}

        {isFetching && spaces.length === 0 && (
          <ListSkeleton label={t("explore.loading")} count={4} lines={3} />
        )}

        {error && (
          <Typography level="body-sm" color="danger">
            {error.message}
          </Typography>
        )}

        {!isFetching && !error && spaces.length === 0 && (
          <Stack direction="column" alignItems="center" spacing={0.5} py={6}>
            <Typography level="body-md" fontWeight="bold">
              {hasFilters ? t("explore.noResults") : t("explore.empty")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {hasFilters ? t("explore.noResultsHint") : t("explore.emptyHint")}
            </Typography>
          </Stack>
        )}

        {spaces.length > 0 && (
          <div
            css={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: theme.spacing(2)
            }}
          >
            {spaces.map((space) => (
              <ExploreSpaceCard
                key={space.id}
                space={space}
                onSelectTrait={setTrait}
                onSelectGame={setGameId}
              />
            ))}
          </div>
        )}

        {hasNextPage && (
          <Button
            color="neutral"
            variant="soft"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            css={{ alignSelf: "center" }}
          >
            {isFetchingNextPage ? t("explore.loading") : t("explore.loadMore")}
          </Button>
        )}
      </Stack>
    </Stack>
  );
});
