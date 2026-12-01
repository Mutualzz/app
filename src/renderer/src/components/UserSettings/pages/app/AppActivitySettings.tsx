import { Button } from "@components/Button";
import { ClearActivityHistoryConfirm } from "@components/Modals/ClearActivityHistoryConfirm";
import {
  SettingsActionRow,
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Checkbox, Stack, Typography } from "@mutualzz/ui-web";
import { MEDIA_APPS } from "@renderer/presence/mediaApps";
import { useQueryClient } from "@tanstack/react-query";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const AppActivitySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const queryClient = useQueryClient();
  const { openModal } = useModal();

  if (!settings) return null;

  const enabledMusicAppCount = MEDIA_APPS.filter(
    (mediaApp) => !settings.disabledMusicApps.includes(mediaApp.applicationId)
  ).length;
  const allMusicAppsEnabled = enabledMusicAppCount === MEDIA_APPS.length;

  const clearHistory = async () => {
    try {
      await app.rest.delete("/@me/activity-history");
      await queryClient.invalidateQueries({
        queryKey: ["user-recent-activities"]
      });
      toast.success(t("notifications.clearRecentActivityDone"));
    } catch {
      toast.error(t("notifications.clearRecentActivityError"));
      throw new Error("clear failed");
    }
  };

  return (
    <SettingsSection>
      <SettingsToggleRow
        title={t("notifications.shareActivity")}
        description={t("notifications.shareActivityDescription")}
        checked={settings.shareActivity}
        onChange={(checked) => {
          settings.setShareActivity(checked);
          void settings.sync();
        }}
      />

      {isElectron && (
        <SettingsToggleRow
          title={t("desktop.shareRpcPresence")}
          description={t("desktop.shareRpcPresenceDescription")}
          checked={settings.shareRpcPresence}
          onChange={(checked) => settings.setShareRpcPresence(checked)}
        />
      )}

      {isElectron && (
        <Stack direction="column" spacing={2}>
          <SettingsToggleRow
            title={t("desktop.shareMusicActivity")}
            description={t("desktop.shareMusicActivityDescription")}
            checked={settings.shareMusicActivity}
            onChange={(checked) => settings.setShareMusicActivity(checked)}
          />
          {settings.shareMusicActivity && (
            <Stack direction="column" spacing={1}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography level="body-sm" textColor="muted">
                  {t("desktop.musicAppsSelected", {
                    selected: enabledMusicAppCount,
                    total: MEDIA_APPS.length
                  })}
                </Typography>
                <Button
                  variant="plain"
                  size="sm"
                  onClick={() =>
                    settings.setAllMusicAppsEnabled(!allMusicAppsEnabled)
                  }
                >
                  {allMusicAppsEnabled
                    ? t("desktop.selectNone")
                    : t("desktop.selectAll")}
                </Button>
              </Stack>
              <Stack
                css={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                  gap: 8
                }}
              >
                {MEDIA_APPS.map((mediaApp) => {
                  const isEnabled = !settings.disabledMusicApps.includes(
                    mediaApp.applicationId
                  );
                  return (
                    <Checkbox
                      key={mediaApp.applicationId}
                      size="sm"
                      label={mediaApp.name}
                      checked={isEnabled}
                      onChange={() =>
                        settings.setMusicAppEnabled(
                          mediaApp.applicationId,
                          !isEnabled
                        )
                      }
                    />
                  );
                })}
              </Stack>
            </Stack>
          )}
        </Stack>
      )}

      <SettingsToggleRow
        title={t("notifications.shareRecentActivity")}
        description={t("notifications.shareRecentActivityDescription")}
        checked={settings.shareRecentActivity}
        onChange={(checked) => {
          settings.setShareRecentActivity(checked);
          void settings.sync();
          void queryClient.invalidateQueries({
            queryKey: ["user-recent-activities"]
          });
        }}
      />

      <SettingsActionRow
        title={t("notifications.clearRecentActivity")}
        description={t("notifications.clearRecentActivityDescription")}
        actionLabel={t("notifications.clearRecentActivityAction")}
        actionColor="danger"
        onClick={() =>
          openModal(
            "clear-activity-history",
            <ClearActivityHistoryConfirm onConfirm={clearHistory} />
          )
        }
      />
    </SettingsSection>
  );
});
