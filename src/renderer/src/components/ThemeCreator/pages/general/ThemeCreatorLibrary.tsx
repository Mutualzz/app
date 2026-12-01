import { Button } from "@components/Button";
import {
  THEME_TYPE_FILTERS,
  ThemeRow,
  type ThemeTypeFilter
} from "@components/ThemeList/ThemeList";
import { useAppStore } from "@hooks/useStores";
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

export const ThemeCreatorLibrary = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.themeCreator;
  const { values, spaceId } = creator;
  const { deleteTheme } = useThemeCreatorActions();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ThemeTypeFilter>("all");

  const query = search.trim().toLowerCase();
  const matching = (themes: Theme[]) =>
    sortThemes(
      themes.filter(
        (theme) =>
          (typeFilter === "all" || theme.type === typeFilter) &&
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
            : !!theme.authorId && !theme.spaceId
        )
      )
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

  const deleteHandler = (theme: Theme, source: ThemeCreatorLoadedType) => {
    if (source === "draft")
      return () => app.drafts.deleteThemeDraft(Theme.serialize(theme));
    if (source === "custom") return () => deleteTheme(theme.id);
    return undefined;
  };

  return (
    <Stack direction="column" spacing={3}>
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
      </Stack>

      {groups.map((group) => (
        <Stack key={group.key} direction="column" spacing={2}>
          <Typography level="label-xs">{group.title}</Typography>
          <Stack direction="column" css={{ gap: 10 }}>
            {group.themes.map((theme) => (
              <ThemeRow
                key={theme.id}
                name={theme.name}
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
      ))}

      {groups.length === 0 && (
        <Typography level="body-sm" textColor="muted">
          {t("profile.inspector.appearance.noThemesFound")}
        </Typography>
      )}
    </Stack>
  );
});
