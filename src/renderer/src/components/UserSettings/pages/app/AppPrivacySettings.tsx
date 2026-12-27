import { useAppStore } from "@hooks/useStores";
import { privacyLabelKey, type AccountSettingsPatch } from "@mutualzz/client";
import {
  DM_PRIVACY_OPTIONS,
  HttpException,
  HttpStatusCode,
  PROFILE_VISIBILITY_OPTIONS,
  type DmPrivacy,
  type ProfileVisibility
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { toast } from "react-toastify";
import { NsfwVerificationConfirm } from "@components/Modals/NsfwVerificationConfirm";
import { Button } from "@components/Button";

export const AppPrivacySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const { openModal } = useModal();
  const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : t("privacy.nsfwFailed");

  if (!settings) return null;

  const patchExtended = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
  };

  const privacyLabel = (value: DmPrivacy | ProfileVisibility) =>
    t(privacyLabelKey(value));

  const startVerification = async () => {
    const browserTab = window.api ? null : window.open("", "_blank");
    try {
      const result = await settings.startAgeVerification();
      if (result.status === "verified") {
        browserTab?.close();
        await settings.setNsfwEnabled(true);
        return;
      }
      if (!result.url) {
        browserTab?.close();
        return;
      }
      if (window.api) {
        await window.api.shell.openExternal(result.url);
      } else if (browserTab) {
        browserTab.opener = null;
        browserTab.location.href = result.url;
      }
    } catch (error) {
      browserTab?.close();
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const handleNsfwToggle = async (checked: boolean) => {
    try {
      await settings.setNsfwEnabled(checked);
    } catch (error) {
      if (
        checked &&
        error instanceof HttpException &&
        error.status === HttpStatusCode.Forbidden
      ) {
        openModal(
          "nsfw-verification",
          <NsfwVerificationConfirm onConfirm={startVerification} />
        );
        return;
      }
      toast.error(errorMessage(error));
    }
  };

  return (
    <Stack spacing={7.5} direction="column">
      <SettingsSection>
        <SettingsToggleRow
          title={t("privacy.nsfw")}
          description={t("privacy.nsfwDescription")}
          checked={settings.nsfwEnabled}
          onChange={(checked) => void handleNsfwToggle(checked)}
        />
        {settings.ageVerificationPending && (
          <Stack direction="row" alignItems="center" spacing={2}>
            <Typography>{t("privacy.nsfwVerifying")}</Typography>
            <Button
              size="sm"
              color="neutral"
              loading={settings.ageVerificationChecking}
              onClick={() => void settings.checkAgeVerification()}
            >
              {t("privacy.nsfwCheckAgain")}
            </Button>
          </Stack>
        )}
      </SettingsSection>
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
          title={t("privacy.shareSpaceInsights")}
          description={t("privacy.shareSpaceInsightsDescription")}
          checked={settings.shareSpaceInsights}
          onChange={(checked) => {
            settings.setShareSpaceInsights(checked);
            void settings.sync();
          }}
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
