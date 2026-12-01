import { ThemeList } from "@components/ThemeList/ThemeList";
import { usePrefersDark } from "@hooks/usePrefersDark";
import { useAppStore } from "@hooks/useStores";
import { baseDarkTheme, baseLightTheme } from "@mutualzz/ui-core";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const OnboardingThemePicker = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const prefersDark = usePrefersDark();
  const settings = app.settings;

  if (!settings) return null;

  return (
    <ThemeList
      height={360}
      selectedId={settings.currentTheme ?? null}
      onSelect={(theme) => settings.patchSettings({ currentTheme: theme.id })}
      noneLabel={t("appearance.syncWithSystem")}
      noneTheme={prefersDark ? baseDarkTheme : baseLightTheme}
      onSelectNone={() => settings.patchSettings({ currentTheme: null })}
    />
  );
});
