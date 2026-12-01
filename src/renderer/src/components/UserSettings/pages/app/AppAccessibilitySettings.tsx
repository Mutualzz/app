import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppAccessibilitySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  return (
    <SettingsSection title={t("accessibility.title")}>
      <SettingsToggleRow
        title={t("accessibility.reducedMotion")}
        description={t("accessibility.reducedMotionDescription")}
        checked={settings.reducedMotion}
        onChange={(checked) =>
          settings.patchSettings({ reducedMotion: checked })
        }
      />

      <SettingsToggleRow
        title={t("accessibility.highContrast")}
        description={t("accessibility.highContrastDescription")}
        checked={settings.highContrast}
        onChange={(checked) =>
          settings.patchSettings({ highContrast: checked })
        }
      />
    </SettingsSection>
  );
});
