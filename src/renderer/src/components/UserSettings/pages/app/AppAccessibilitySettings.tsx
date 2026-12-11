import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import {
  COSMETIC_ANIMATION_MODE_OPTIONS,
  type CosmeticAnimationMode
} from "@mutualzz/types";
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

      <SettingsSelectField
        title={t("accessibility.cosmeticAnimation")}
        description={t("accessibility.cosmeticAnimationDescription")}
        value={settings.cosmeticAnimation}
        onChange={(value) =>
          settings.patchSettings({
            cosmeticAnimation: value as CosmeticAnimationMode
          })
        }
        options={COSMETIC_ANIMATION_MODE_OPTIONS.map((mode) => ({
          value: mode,
          label: t(`accessibility.cosmeticAnimationModes.${mode}`)
        }))}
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
