import { Button } from "@components/Button";
import {
  THEME_TYPE_FILTERS,
  ThemeRow,
  type ThemeTypeFilter
} from "@components/ThemeList/ThemeList";
import { FontLibraryBrowser } from "@components/FontPicker/FontLibraryBrowser";
import { useDebouncedQuery } from "@components/Staff/lookup/staffLookup";
import {
  useThemeLibrary,
  type ThemeLibrarySort
} from "@components/ThemeLibrary/useThemeLibrary";
import { useAppStore } from "@hooks/useStores";
import type { APITheme } from "@mutualzz/types";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { Theme } from "@stores/objects/Theme";
import type { ThemeCreatorLoadedType } from "@stores/ThemeCreator.store";
import { sortThemes } from "@utils/index";
import { THEME_COLLECTION_ORDER } from "@utils/themeCollections";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useThemeCreatorActions } from "../../useThemeCreatorActions";

interface LibraryGroup {
  key: string;
  title: string;
  source: ThemeCreatorLoadedType;
  themes: Theme[];
}

const LIBRARY_SORTS: ThemeLibrarySort[] = ["popular", "new"];
const STYLE_FILTERS = ["all", "normal", "gradient"] as const;
type StyleFilter = (typeof STYLE_FILTERS)[number];
const LIBRARY_TABS = ["themesTab", "fontsTab"] as const;
type LibraryTab = (typeof LIBRARY_TABS)[number];

export const ThemeCreatorLibrary = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.themeCreator;
  const { values, spaceId } = creator;
  const { deleteTheme } = useThemeCreatorActions();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ThemeTypeFilter>("all");
  const [styleFilter, setStyleFilter] = useState<StyleFilter>("all");
  const [sort, setSort] = useState<ThemeLibrarySort>("popular");
  const [tab, setTab] = useState<LibraryTab>("themesTab");
  const debouncedSearch = useDebouncedQuery(search.trim());
  const community = useThemeLibrary({
    query: debouncedSearch,
    type: typeFilter === "all" ? undefined : typeFilter,
    style: styleFilter === "all" ? undefined : styleFilter,
    sort
  });

  const query = search.trim().toLowerCase();
  const matching = (themes: Theme[]) =>
    sortThemes(
      themes.filter(
        (theme) =>
          (typeFilter === "all" || theme.type === typeFilter) &&
          (styleFilter === "all" || theme.style === styleFilter) &&
          (!query || theme.name.toLowerCase().includes(query))
      )
    );

  const builtInThemes = matching(
    app.themes.all.filter((theme) => !theme.authorId && !theme.spaceId)
  );

  const groups: LibraryGroup[] = [
    {
      key: "custom",
      title: spaceId
        ? t("themeCreator.library.spaceThemes")
        : t("themeCreator.library.yourThemes"),
      source: "custom" as const,
      themes: matching(
        app.themes.all.filter((theme) =>
          spaceId
            ? theme.spaceId === spaceId
            : theme.authorId === app.account?.id && !theme.spaceId
        )
      )
    },
    {
      key: "saved",
      title: t("appearance.savedThemes"),
      source: "library" as const,
      themes: matching(app.themes.saved)
    },
    {
      key: "drafts",
      title: t("themeCreator.library.drafts"),
      source: "draft" as const,
      themes: matching(
        Array.from(app.drafts.themes.values()).map(
          (draft) => new Theme(app, draft)
        )
      )
    },
    ...THEME_COLLECTION_ORDER.map((collection) => ({
      key: collection,
      title: t(`themeCreator.library.collections.${collection}`),
      source: "default" as const,
      themes: builtInThemes.filter(
        (theme) => (theme.collection ?? "classic") === collection
      )
    }))
  ].filter((group) => group.themes.length > 0);

  const listedIds = new Set(
    groups.flatMap((group) => group.themes.map((theme) => theme.id))
  );
  const communityThemes = (community.data?.pages ?? [])
    .flatMap((page) => page.themes)
    .filter((theme) => !listedIds.has(theme.id));

  const communityDetail = (theme: APITheme) =>
    [
      theme.author?.globalName ?? theme.author?.username,
      t("fonts.uses", { count: theme.useCount ?? 0 })
    ]
      .filter(Boolean)
      .join(" · ");

  const communityGroup = (
    <Stack direction="column" spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography level="label-xs">
          {t("themeCreator.library.community")}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          {LIBRARY_SORTS.map((option) => (
            <Button
              key={option}
              size="sm"
              variant={option === sort ? "soft" : "plain"}
              aria-pressed={option === sort}
              onClick={() => setSort(option)}
            >
              {t(`themeCreator.library.${option}`)}
            </Button>
          ))}
        </Stack>
      </Stack>
      <Stack direction="column" css={{ gap: 10 }}>
        {communityThemes.map((theme) => (
          <ThemeRow
            key={theme.id}
            name={theme.name}
            detail={communityDetail(theme)}
            description={theme.description}
            theme={theme}
            selected={values.id === theme.id}
            onSelect={() => creator.openTheme(theme, "library")}
          />
        ))}
      </Stack>
      {community.hasNextPage && (
        <Button
          size="sm"
          color="neutral"
          loading={community.isFetchingNextPage}
          onClick={() => void community.fetchNextPage()}
        >
          {t("themeCreator.library.loadMore")}
        </Button>
      )}
    </Stack>
  );

  const deleteHandler = (theme: Theme, source: ThemeCreatorLoadedType) => {
    if (source === "draft")
      return () => app.drafts.deleteThemeDraft(Theme.serialize(theme));
    if (source === "custom") return () => deleteTheme(theme.id);
    return undefined;
  };

  const renderGroup = (group: LibraryGroup) => (
    <Stack key={group.key} direction="column" spacing={2}>
      <Typography level="label-xs">{group.title}</Typography>
      <Stack direction="column" css={{ gap: 10 }}>
        {group.themes.map((theme) => (
          <ThemeRow
            key={theme.id}
            name={theme.name}
            detail={
              theme.isRemoved ? t("themeCreator.library.removed") : undefined
            }
            description={theme.description}
            theme={theme}
            selected={group.source !== "default" && values.id === theme.id}
            onSelect={() =>
              creator.openTheme(Theme.serialize(theme), group.source)
            }
            onDelete={deleteHandler(theme, group.source)}
            deleteLabel={
              group.source === "draft"
                ? t("themeCreator.actions.deleteDraft")
                : t("themeCreator.actions.deleteTheme")
            }
          />
        ))}
      </Stack>
    </Stack>
  );

  const tabs = (
    <Stack direction="row" spacing={0.75}>
      {LIBRARY_TABS.map((option) => (
        <Button
          key={option}
          size="sm"
          variant={option === tab ? "soft" : "plain"}
          aria-pressed={option === tab}
          onClick={() => setTab(option)}
        >
          {t(`themeCreator.library.${option}`)}
        </Button>
      ))}
    </Stack>
  );

  if (tab === "fontsTab")
    return (
      <Stack direction="column" spacing={3}>
        {tabs}
        <FontLibraryBrowser />
      </Stack>
    );

  return (
    <Stack direction="column" spacing={3}>
      {tabs}
      <Stack direction="column" spacing={2}>
        <Input
          fullWidth
          size="sm"
          type="text"
          value={search}
          aria-label={t("profile.inspector.appearance.searchThemes")}
          placeholder={t("profile.inspector.appearance.searchThemes")}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Stack direction="row" spacing={0.75}>
          {THEME_TYPE_FILTERS.map((filter) => (
            <Button
              key={filter}
              size="sm"
              variant={filter === typeFilter ? "soft" : "plain"}
              aria-pressed={filter === typeFilter}
              onClick={() => setTypeFilter(filter)}
            >
              {filter === "all"
                ? t("themeCreator.manage.all")
                : t(`themeCreator.filters.${filter}`)}
            </Button>
          ))}
        </Stack>
        <Stack direction="row" spacing={0.75}>
          {STYLE_FILTERS.map((filter) => (
            <Button
              key={filter}
              size="sm"
              variant={filter === styleFilter ? "soft" : "plain"}
              aria-pressed={filter === styleFilter}
              onClick={() => setStyleFilter(filter)}
            >
              {filter === "all"
                ? t("themeCreator.manage.all")
                : t(`themeCreator.filters.${filter}`)}
            </Button>
          ))}
        </Stack>
      </Stack>

      {groups.filter((group) => group.source !== "default").map(renderGroup)}
      {communityThemes.length > 0 && communityGroup}
      {groups.filter((group) => group.source === "default").map(renderGroup)}

      {groups.length === 0 && communityThemes.length === 0 && (
        <Typography level="body-sm" textColor="muted">
          {t("profile.inspector.appearance.noThemesFound")}
        </Typography>
      )}
    </Stack>
  );
});
