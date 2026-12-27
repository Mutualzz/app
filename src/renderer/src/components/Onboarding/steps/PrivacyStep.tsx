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
import { useState } from "react";
import { Stack, Typography } from "@mutualzz/ui-web";
import { UserProfilePopout } from "@components/Profile/popout/UserProfilePopout";
import { Button } from "@components/Button";

type PreviewViewer = "stranger" | "friend";

const PREVIEW_VIEWERS: PreviewViewer[] = ["stranger", "friend"];

export const PrivacyStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const account = app.account;

  const [viewer, setViewer] = useState<PreviewViewer>("stranger");

  if (!settings || !account) return null;

  const allows = (audience: DmPrivacy | ProfileVisibility) =>
    audience === "everyone" || (audience === "friends" && viewer === "friend");

  const viewAs = {
    profileHidden: !allows(settings.profileVisibility),
    canDm: allows(settings.whoCanDm),
    showActivity: settings.shareActivity,
    showRecentActivity: settings.shareRecentActivity
  };

  return (
    <OnboardingStepLayout title={t("onboarding.steps.privacy.title")}>
      <Stack direction="row" flexWrap="wrap" spacing={8}>
        <Stack direction="column" css={{ flex: "1 1 320px" }}>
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
        </Stack>
        <Stack direction="column" spacing={2}>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Typography level="body-sm" fontWeight={500} textColor="muted">
              {t("onboarding.steps.privacy.previewAs")}
            </Typography>
            {PREVIEW_VIEWERS.map((option) => (
              <Button
                key={option}
                size="sm"
                variant={option === viewer ? "soft" : "plain"}
                aria-pressed={option === viewer}
                onClick={() => setViewer(option)}
              >
                {t(`onboarding.steps.privacy.viewers.${option}`)}
              </Button>
            ))}
          </Stack>
          <UserProfilePopout user={account} viewAs={viewAs} />
        </Stack>
      </Stack>
    </OnboardingStepLayout>
  );
});
