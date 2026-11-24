import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ListSectionHeader } from "@components/ListSection";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import type { ThemeCollection } from "@mutualzz/ui-core";
import { Paper, Stack, Typography } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import { Theme } from "@stores/objects/Theme";
import type {
  ThemeCreatorFilter,
  ThemeCreatorLoadedType
} from "@stores/ThemeCreator.store";
import { sortThemes } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useThemeCreatorActions } from "../../useThemeCreatorActions";

type LibrarySectionKey = "custom" | "drafts" | "builtIn";

const collectionOrder: ThemeCollection[] = [
  "classic",
  "gothic",
  "romance",
  "ethereal",
  "arcane",
  "ocean",
  "nature",
  "industrial"
];

const availableFilters: ThemeCreatorFilter[] = [
  "light",
  "dark",
  "adaptive",
  "normal",
  "gradient"
];

const swatchStyle = {
  width: 12,
  height: 12,
  borderRadius: "50%",
  border: "1px solid rgba(127, 127, 127, 0.4)",
  flexShrink: 0
};

interface LibraryRowProps {
  theme: Theme;
  selected: boolean;
  onOpen: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
}

const LibraryRow = ({
  theme,
  selected,
  onOpen,
  onDelete,
  deleteLabel
}: LibraryRowProps) => (
  <Paper
    direction="row"
    alignItems="center"
    spacing={1.25}
    px={1}
    py={0.5}
    minHeight={28}
    borderRadius={6}
    variant={selected ? "soft" : "plain"}
    onClick={onOpen}
    css={{ cursor: "pointer" }}
  >
    <Stack direction="row" spacing={0.5}>
      <span css={{ ...swatchStyle, background: theme.colors.background }} />
      <span css={{ ...swatchStyle, background: theme.colors.primary }} />
    </Stack>
    <Typography
      level="label-sm"
      whiteSpace="nowrap"
      overflow="hidden"
      textOverflow="ellipsis"
      css={{ flex: 1, minWidth: 0 }}
    >
      {theme.name}
    </Typography>
    {onDelete && deleteLabel && (
      <Tooltip content={deleteLabel} placement="top">
        <IconButton
          size="sm"
          variant="plain"
          color="danger"
          aria-label={deleteLabel}
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
        >
          <TrashIcon />
        </IconButton>
      </Tooltip>
    )}
  </Paper>
);

export const ThemeCreatorLibrary = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.themeCreator;
  const { values, filters, spaceId } = creator;
  const { deleteTheme } = useThemeCreatorActions();

  const builtInThemes = creator.filter(
    app.themes.all.filter((theme) => !theme.author && !theme.spaceId)
  );
  const draftThemes = creator.filter(
    Array.from(app.drafts.themes.values()).map((draft) => new Theme(app, draft))
  );
  const customThemes = creator.filter(
    app.themes.all.filter((theme) =>
      spaceId ? theme.spaceId === spaceId : !!theme.authorId && !theme.spaceId
    )
  );

  const collectionGroups = collectionOrder
    .map((collection) => ({
      collection,
      themes: builtInThemes.filter(
        (theme) => (theme.collection ?? "classic") === collection
      )
    }))
    .filter((group) => group.themes.length > 0);

  const toggleFilter = (filter: ThemeCreatorFilter) => {
    if (filters.includes(filter)) creator.removeFilter(filter);
    else creator.addFilter(filter);
  };

  const sections: {
    key: LibrarySectionKey;
    title: string;
    source: ThemeCreatorLoadedType;
    themes: Theme[];
  }[] = [
    {
      key: "custom",
      title: spaceId
        ? t("themeCreator.library.spaceThemes")
        : t("themeCreator.library.yourThemes"),
      source: "custom",
      themes: customThemes
    },
    {
      key: "drafts",
      title: t("themeCreator.library.drafts"),
      source: "draft",
      themes: draftThemes
    },
    {
      key: "builtIn",
      title: t("themeCreator.library.builtIn"),
      source: "default",
      themes: builtInThemes
    }
  ];

  const [openSectionKeys, setOpenSectionKeys] = useState<
    Set<LibrarySectionKey>
  >(() => {
    const firstFilledSection = sections.find(
      (section) => section.themes.length > 0
    );
    return new Set(firstFilledSection ? [firstFilledSection.key] : []);
  });

  const [openCollections, setOpenCollections] = useState<Set<ThemeCollection>>(
    () => {
      const currentCollection = app.themes.get(
        app.settings?.currentTheme ?? ""
      )?.collection;
      return new Set(currentCollection ? [currentCollection] : []);
    }
  );

  const toggleSection = (sectionKey: LibrarySectionKey) => {
    setOpenSectionKeys((previous) => {
      const next = new Set(previous);
      if (next.has(sectionKey)) next.delete(sectionKey);
      else next.add(sectionKey);
      return next;
    });
  };

  const toggleCollection = (collection: ThemeCollection) => {
    setOpenCollections((previous) => {
      const next = new Set(previous);
      if (next.has(collection)) next.delete(collection);
      else next.add(collection);
      return next;
    });
  };

  const renderThemeRows = (themes: Theme[], source: ThemeCreatorLoadedType) => (
    <Stack direction="column" spacing={0.25}>
      {sortThemes(themes).map((theme) => (
        <LibraryRow
          key={theme.id}
          theme={theme}
          selected={source !== "default" && values.id === theme.id}
          onOpen={() => creator.openTheme(Theme.serialize(theme), source)}
          onDelete={
            source === "draft"
              ? () => app.drafts.deleteThemeDraft(Theme.serialize(theme))
              : source === "custom"
                ? () => deleteTheme(theme.id)
                : undefined
          }
          deleteLabel={
            source === "draft"
              ? t("themeCreator.actions.deleteDraft")
              : t("themeCreator.actions.deleteTheme")
          }
        />
      ))}
    </Stack>
  );

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="row" spacing={0.75} flexWrap="wrap">
        <Button
          size="sm"
          variant={filters.length === 0 ? "soft" : "plain"}
          onClick={() => creator.resetFilters()}
        >
          {t("themeCreator.manage.all")}
        </Button>
        {availableFilters.map((filter) => (
          <Button
            key={filter}
            size="sm"
            variant={filters.includes(filter) ? "soft" : "plain"}
            onClick={() => toggleFilter(filter)}
          >
            {t(`themeCreator.filters.${filter}`)}
          </Button>
        ))}
      </Stack>

      {sections.map((section) => {
        const open = openSectionKeys.has(section.key);

        return (
          <Stack key={section.key} direction="column" spacing={2.5}>
            <ListSectionHeader
              name={`${section.title} - ${section.themes.length}`}
              open={open}
              onToggle={() => toggleSection(section.key)}
            />
            {open &&
              (section.themes.length === 0 ? (
                <Typography level="body-xs" textColor="muted">
                  {t("themeCreator.manage.noThemesAvailable")}
                </Typography>
              ) : section.key === "builtIn" ? (
                <Stack direction="column" spacing={3.5} pl={1.5}>
                  {collectionGroups.map((group) => {
                    const collectionOpen = openCollections.has(
                      group.collection
                    );

                    return (
                      <Stack
                        key={group.collection}
                        direction="column"
                        spacing={1}
                      >
                        <ListSectionHeader
                          name={`${t(`themeCreator.library.collections.${group.collection}`)} - ${group.themes.length}`}
                          open={collectionOpen}
                          onToggle={() => toggleCollection(group.collection)}
                        />
                        {collectionOpen && (
                          <Stack pl={1.5}>
                            {renderThemeRows(group.themes, "default")}
                          </Stack>
                        )}
                      </Stack>
                    );
                  })}
                </Stack>
              ) : (
                renderThemeRows(section.themes, section.source)
              ))}
          </Stack>
        );
      })}
    </Stack>
  );
});
