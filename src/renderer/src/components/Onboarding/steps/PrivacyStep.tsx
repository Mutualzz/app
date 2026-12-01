import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { privacyLabelKey } from "@mutualzz/client";
import {
  DM_PRIVACY_OPTIONS,
  PROFILE_VISIBILITY_OPTIONS,
  type DmPrivacy,
  type ProfileVisibility
} from "@mutualzz/types";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { OnboardingStepLayout } from "../OnboardingStepLayout";

export const PrivacyStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  return (
    <OnboardingStepLayout title={t("onboarding.steps.privacy.title")}>
      <SettingsSection>
        <SettingsSelectField
          title={t("privacy.whoCanDm")}
          description={t("privacy.whoCanDmDescription")}
          value={settings.whoCanDm}
          onChange={(value) =>
            settings.patchSettings({ whoCanDm: value as DmPrivacy })
          }
          options={DM_PRIVACY_OPTIONS.map((value) => ({
            value,
            label: t(privacyLabelKey(value))
          }))}
        />
        <SettingsSelectField
          title={t("privacy.profileVisibility")}
          description={t("privacy.profileVisibilityDescription")}
          value={settings.profileVisibility}
          onChange={(value) =>
            settings.patchSettings({
              profileVisibility: value as ProfileVisibility
            })
          }
          options={PROFILE_VISIBILITY_OPTIONS.map((value) => ({
            value,
            label: t(privacyLabelKey(value))
          }))}
        />
        <SettingsToggleRow
          title={t("notifications.shareActivity")}
          description={t("notifications.shareActivityDescription")}
          checked={settings.shareActivity}
          onChange={(checked) => settings.setShareActivity(checked)}
        />
        <SettingsToggleRow
          title={t("notifications.shareRecentActivity")}
          description={t("notifications.shareRecentActivityDescription")}
          checked={settings.shareRecentActivity}
          onChange={(checked) => settings.setShareRecentActivity(checked)}
        />
      </SettingsSection>
    </OnboardingStepLayout>
  );
});
