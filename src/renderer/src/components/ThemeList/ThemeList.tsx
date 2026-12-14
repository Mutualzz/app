import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import {
  type ColorLike,
  extractColors,
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { CheckIcon, TrashIcon } from "@phosphor-icons/react";
import type { Theme } from "@stores/objects/Theme";
import { sortThemes } from "@utils/index";
import { THEME_COLLECTION_ORDER } from "@utils/themeCollections";
import { observer } from "mobx-react-lite";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export const THEME_TYPE_FILTERS = ["all", "dark", "light"] as const;

export type ThemeTypeFilter = (typeof THEME_TYPE_FILTERS)[number];

const solidColor = (color: ColorLike) => extractColors(color)?.[0] ?? color;

interface ThemeRowProps {
  name: string;
  detail?: string;
  description?: string | null;
  selected: boolean;
  onSelect: () => void;
  theme?: {
    colors: Pick<Theme["colors"], "background" | "primary">;
    typography: { colors: Pick<Theme["typography"]["colors"], "primary"> };
  };
  onDelete?: () => void;
  deleteLabel?: string;
}

export const ThemeRow = ({
  name,
  detail,
  description,
  selected,
  onSelect,
  theme,
  onDelete,
  deleteLabel
}: ThemeRowProps) => {
  const row = (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      css={(appTheme) => ({
        appearance: "none",
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: appTheme.spacing(2),
        width: "100%",
        height: 40,
        padding: `0 ${onDelete ? "40px" : appTheme.spacing(3)} 0 ${appTheme.spacing(4)}`,
        overflow: "hidden",
        border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
        borderRadius: 6,
        fontFamily: "inherit",
        fontSize: 14,
        fontWeight: 600,
        textAlign: "left",
        cursor: "pointer",
        background: theme?.colors.background ?? "transparent",
        color: theme
          ? solidColor(theme.typography.colors.primary)
          : typographyColorVar("primary"),
        outline: selected ? `2px solid ${themeColorVar("primary")}` : "none",
        outlineOffset: 1,
        "&:hover": {
          borderColor: themeColorVar("primary")
        },
        "&:focus-visible": {
          outline: `2px solid ${themeColorVar("primary")}`,
          outlineOffset: 2
        }
      })}
    >
      {theme && (
        <span
          css={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: 5,
            background: theme.colors.primary
          }}
        />
      )}
      <span
        css={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}
      >
        {name}
      </span>
      {detail && (
        <span
          css={{
            flexShrink: 1,
            minWidth: 0,
            maxWidth: "50%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: 12,
            fontWeight: 400,
            opacity: 0.7
          }}
        >
          {detail}
        </span>
      )}
      {selected && (
        <CheckIcon size={14} weight="bold" css={{ flexShrink: 0 }} />
      )}
    </button>
  );

  return (
    <div css={{ position: "relative", minWidth: 0 }}>
      {description ? (
        <Tooltip content={description} placement="top">
          {row}
        </Tooltip>
      ) : (
        row
      )}
      {onDelete && (
        <div
          css={{
            position: "absolute",
            top: 0,
            bottom: 0,
            right: 6,
            display: "flex",
            alignItems: "center"
          }}
        >
          <Tooltip content={deleteLabel} placement="top">
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              aria-label={deleteLabel}
              onClick={onDelete}
            >
              <TrashIcon weight="fill" />
            </IconButton>
          </Tooltip>
        </div>
      )}
    </div>
  );
};

interface ThemeListProps {
  selectedId: string | null;
  onSelect: (theme: Theme) => void;
  noneLabel: string;
  noneTheme?: Pick<Theme, "colors" | "typography">;
  onSelectNone: () => void;
  onDelete?: (themeId: string) => void;
  height?: number;
  spaceId?: string;
  customLabel?: string;
  customEmptyLabel?: string;
}

export const ThemeList = observer(
  ({
    selectedId,
    onSelect,
    noneLabel,
    noneTheme,
    onSelectNone,
    onDelete,
    height,
    spaceId,
    customLabel,
    customEmptyLabel
  }: ThemeListProps) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState<ThemeTypeFilter>("all");

    const query = search.trim().toLowerCase();
    const themes = sortThemes(
      app.themes.all.filter(
        (theme) =>
          (typeFilter === "all" || theme.type === typeFilter) &&
          (!query || theme.name.toLowerCase().includes(query))
      )
    );
    const listedThemes = themes.filter((theme) => !theme.isRemoved);
    const customThemes = themes.filter((theme) =>
      spaceId
        ? theme.spaceId === spaceId
        : theme.authorId === app.account?.id && !theme.spaceId
    );
    const savedThemes = listedThemes.filter(
      (theme) =>
        (app.themes.isSaved(theme.id) ||
          (theme.id === selectedId && !!theme.authorId)) &&
        !customThemes.some((custom) => custom.id === theme.id)
    );
    const showEmptyCustom =
      customThemes.length === 0 && !query && !!customEmptyLabel;
    const groups = THEME_COLLECTION_ORDER.map((collection) => ({
      collection,
      themes: themes.filter(
        (theme) =>
          !theme.authorId &&
          !theme.spaceId &&
          (theme.collection ?? "classic") === collection
      )
    })).filter((group) => group.themes.length > 0);

    const grid = (children: ReactNode) => (
      <div
        css={(theme) => ({
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
          gap: theme.spacing(2.5)
        })}
      >
        {children}
      </div>
    );

    const renderRows = (rowThemes: Theme[], own: boolean) =>
      grid(
        rowThemes.map((theme) => (
          <ThemeRow
            key={theme.id}
            name={theme.name}
            detail={
              theme.isRemoved ? t("themeCreator.library.removed") : undefined
            }
            description={theme.description}
            theme={theme}
            selected={theme.id === selectedId}
            onSelect={() => {
              if (!theme.isRemoved) onSelect(theme);
            }}
            onDelete={own && onDelete ? () => onDelete(theme.id) : undefined}
            deleteLabel={t("themeCreator.actions.deleteTheme")}
          />
        ))
      );

    return (
      <Stack direction="column" spacing={3} width="100%">
        <Stack direction="row" flexWrap="wrap" alignItems="center" spacing={2}>
          <div css={{ flex: "1 1 180px" }}>
            <Input
              fullWidth
              size="sm"
              type="text"
              value={search}
              aria-label={t("profile.inspector.appearance.searchThemes")}
              placeholder={t("profile.inspector.appearance.searchThemes")}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          </div>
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

        <Stack
          direction="column"
          spacing={5}
          p={1}
          css={{
            ...(height ? { maxHeight: height, overflowY: "auto" } : {})
          }}
        >
          {!query &&
            grid(
              <ThemeRow
                name={noneLabel}
                theme={noneTheme}
                selected={selectedId === null}
                onSelect={onSelectNone}
              />
            )}
          {(customThemes.length > 0 || showEmptyCustom) && (
            <Stack direction="column" spacing={2}>
              <Typography level="label-xs">
                {customLabel ?? t("appearance.yourThemes")}
              </Typography>
              {showEmptyCustom ? (
                <Typography level="body-sm" textColor="muted">
                  {customEmptyLabel}
                </Typography>
              ) : (
                renderRows(customThemes, true)
              )}
            </Stack>
          )}
          {savedThemes.length > 0 && (
            <Stack direction="column" spacing={2}>
              <Typography level="label-xs">
                {t("appearance.savedThemes")}
              </Typography>
              {renderRows(savedThemes, false)}
            </Stack>
          )}
          {groups.map((group) => (
            <Stack key={group.collection} direction="column" spacing={2}>
              <Typography level="label-xs">
                {t(`themeCreator.library.collections.${group.collection}`)}
              </Typography>
              {renderRows(group.themes, false)}
            </Stack>
          ))}
          {groups.length === 0 &&
            customThemes.length === 0 &&
            savedThemes.length === 0 && (
              <Typography level="body-sm" textColor="muted">
                {t("profile.inspector.appearance.noThemesFound")}
              </Typography>
            )}
        </Stack>
      </Stack>
    );
  }
);
