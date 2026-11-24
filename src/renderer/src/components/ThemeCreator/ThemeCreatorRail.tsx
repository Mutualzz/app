import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  ImageIcon,
  PaletteIcon,
  SwatchesIcon,
  TextAaIcon,
  TextAlignJustifyIcon,
  WarningIcon
} from "@phosphor-icons/react";
import type { ThemeCreatorPage } from "@stores/ThemeCreator.store";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface RailItem {
  page: ThemeCreatorPage;
  icon: ReactNode;
}

export const ThemeCreatorRail = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const embossed = app.settings?.preferEmbossed;
  const { values, currentPage, panelOpen, togglePage } = app.themeCreator;

  const wallpaperItem: RailItem = {
    page: "wallpaper",
    icon: <ImageIcon weight="fill" />
  };

  const colorItems: RailItem[] = values.adaptive
    ? [{ page: "adaptive", icon: <PaletteIcon weight="fill" /> }, wallpaperItem]
    : [
        { page: "base", icon: <PaletteIcon weight="fill" /> },
        wallpaperItem,
        { page: "feedback", icon: <WarningIcon weight="fill" /> },
        { page: "typography", icon: <TextAaIcon /> }
      ];

  const items: RailItem[] = [
    { page: "library", icon: <SwatchesIcon weight="fill" /> },
    { page: "details", icon: <TextAlignJustifyIcon weight="fill" /> },
    ...colorItems
  ];

  return (
    <Paper
      flexShrink={0}
      width={76}
      height="100%"
      direction="column"
      alignItems="center"
      spacing={1.25}
      px={0.5}
      py={1}
      borderRadius={12}
      variant="elevation"
      elevation={embossed ? 5 : 1}
    >
      {items.map((item) => {
        const active = panelOpen && currentPage === item.page;
        const label = t(`themeCreator.pages.${item.page}`);

        return (
          <Stack
            key={item.page}
            direction="column"
            alignItems="center"
            spacing={0.25}
            onClick={() => togglePage(item.page)}
            css={{ cursor: "pointer", userSelect: "none" }}
          >
            <IconButton
              size="md"
              variant={active ? "soft" : "plain"}
              color={active ? "primary" : undefined}
              aria-pressed={active}
              aria-label={label}
            >
              {item.icon}
            </IconButton>
            <Typography
              level="body-xs"
              fontWeight={active ? 700 : 500}
              textColor={active ? "primary" : "muted"}
              textAlign="center"
              css={{ fontSize: 11 }}
            >
              {label}
            </Typography>
          </Stack>
        );
      })}
    </Paper>
  );
});
