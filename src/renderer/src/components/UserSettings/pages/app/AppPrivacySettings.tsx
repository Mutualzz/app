import { useAppStore } from "@hooks/useStores";
import { privacyLabelKey, type AccountSettingsPatch } from "@mutualzz/client";
import {
  DM_PRIVACY_OPTIONS,
  PROFILE_VISIBILITY_OPTIONS,
  type DmPrivacy,
  type ProfileVisibility
} from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";

export const AppPrivacySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const patchExtended = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
  };

  const privacyLabel = (value: DmPrivacy | ProfileVisibility) =>
    t(privacyLabelKey(value));

  return (
    <Stack spacing={7.5} direction="column">
      <SettingsSection>
        <SettingsSelectField
          title={t("privacy.whoCanDm")}
          description={t("privacy.whoCanDmDescription")}
          value={settings.whoCanDm}
          onChange={(value) => patchExtended({ whoCanDm: value as DmPrivacy })}
          options={DM_PRIVACY_OPTIONS.map((value) => ({
            value,
            label: privacyLabel(value)
          }))}
        />

        <SettingsSelectField
          title={t("privacy.profileVisibility")}
          description={t("privacy.profileVisibilityDescription")}
          value={settings.profileVisibility}
          onChange={(value) =>
            patchExtended({ profileVisibility: value as ProfileVisibility })
          }
          options={PROFILE_VISIBILITY_OPTIONS.map((value) => ({
            value,
            label: privacyLabel(value)
          }))}
        />

        <SettingsToggleRow
          title={t("textAndChat.sendTypingIndicators")}
          description={t("textAndChat.sendTypingIndicatorsDescription")}
          checked={settings.sendTypingIndicators}
          onChange={(checked) =>
            patchExtended({ sendTypingIndicators: checked })
          }
        />

        <SettingsToggleRow
          title={t("privacy.dontShowLinkWarning")}
          description={t("privacy.dontShowLinkWarningDescription")}
          checked={app.dontShowLinkWarning}
          onChange={(checked) => app.setDontShowLinkWarning(checked)}
        />
      </SettingsSection>
    </Stack>
  );
});
