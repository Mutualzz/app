import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { ThemeList } from "@components/ThemeList/ThemeList";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { usePrefersDark } from "@hooks/usePrefersDark";
import { useAppStore } from "@hooks/useStores";
import { baseDarkTheme, baseLightTheme } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon, PaletteIcon } from "@phosphor-icons/react";
import { Theme } from "@stores/objects/Theme";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppAppearanceSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { closeAllModals } = useModal();
  const navigate = useNavigate();
  const { theme: currentTheme, changeTheme, type: currentType } = useTheme();
  const prefersDark = usePrefersDark();
  const systemTheme = prefersDark ? baseDarkTheme : baseLightTheme;

  const { mutate: deleteTheme, isPending: isDeleting } = useMutation({
    mutationKey: ["delete-theme"],
    mutationFn: async (themeId: string) =>
      app.rest.delete<{ id: string }>(`@me/themes/${themeId}`),
    onSuccess: ({ id: themeId }: { id: string }) => {
      const deletingCurrent = currentTheme.id === themeId;

      app.themes.remove(themeId);

      if (deletingCurrent) {
        app.settings?.setCurrentTheme(systemTheme.id);
        app.themes.setCurrentTheme(systemTheme.id);

        changeTheme(Theme.toEmotion(systemTheme));
      }
    }
  });

  const handleThemeChange = (theme: Theme) => {
    if (currentType && theme.id === currentTheme.id) return;
    changeTheme(Theme.toEmotion(theme));
    app.settings?.setCurrentTheme(theme.id);
  };

  const handleSyncWithSystem = () => {
    if (!currentType) return;
    changeTheme(null);
    app.settings?.setCurrentTheme(null);
  };

  return (
    <SettingsCard spacing={2.5}>
      <Stack spacing={1.25} alignItems="center">
        <Typography fontWeight="bold" level="body-lg">
          {t("appearance.themes")}
        </Typography>
        <Tooltip content={t("appearance.createCustomTheme")} placement="top">
          <IconButton
            variant="soft"
            onClick={() => {
              app.themeCreator.setSpaceId(null);
              closeAllModals();
              navigate({ to: "/theme-creator" });
            }}
            size="sm"
          >
            <PaletteIcon weight="fill" />
          </IconButton>
        </Tooltip>
        <Tooltip content={t("appearance.browseThemes")} placement="top">
          <IconButton
            variant="soft"
            onClick={() => {
              app.themeCreator.setSpaceId(null);
              app.themeCreator.setStartPage("library");
              closeAllModals();
              navigate({ to: "/theme-creator" });
            }}
            size="sm"
          >
            <MagnifyingGlassIcon weight="bold" />
          </IconButton>
        </Tooltip>
      </Stack>
      <ThemeList
        selectedId={currentType ? currentTheme.id : null}
        onSelect={handleThemeChange}
        noneLabel={t("appearance.syncWithSystem")}
        noneTheme={systemTheme}
        onSelectNone={handleSyncWithSystem}
        onDelete={(themeId) => {
          if (!isDeleting) deleteTheme(themeId);
        }}
      />
    </SettingsCard>
  );
});
