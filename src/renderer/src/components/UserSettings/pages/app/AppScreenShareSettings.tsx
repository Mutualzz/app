import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { SCREEN_SHARE_QUALITY_OPTIONS } from "@utils/voiceSettings.utils";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppScreenShareSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const screenShareLabel = (value: string) => {
    const key = {
      "720p15": "desktop.screenShareQuality720p15",
      "720p30": "desktop.screenShareQuality720p30",
      "1080p30": "desktop.screenShareQuality1080p30",
      "1080p60": "desktop.screenShareQuality1080p60",
      source: "desktop.screenShareQualitySource"
    }[value];
    return key ? t(key) : value;
  };

  return (
    <SettingsSection>
      <SettingsToggleRow
        title={t("desktop.screenShareIncludeAudio")}
        description={t("desktop.screenShareIncludeAudioDescription")}
        checked={settings.screenShareIncludeAudio}
        onChange={(checked) => {
          settings.setScreenShareIncludeAudio(checked);
        }}
      />

      <SettingsSelectField
        title={t("desktop.screenShareQuality")}
        description={t("desktop.screenShareQualityDescription")}
        value={settings.screenShareQuality}
        onChange={(value) => {
          settings.setScreenShareQuality(
            value as typeof settings.screenShareQuality
          );
        }}
        options={SCREEN_SHARE_QUALITY_OPTIONS.map((option) => ({
          value: option.value,
          label: screenShareLabel(option.value)
        }))}
      />
    </SettingsSection>
  );
});
