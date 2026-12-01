import { observer } from "mobx-react-lite";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useAppStore } from "@hooks/useStores";
import { IconButton } from "@components/IconButton";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useTranslation } from "react-i18next";
import { SpeakerHighIcon } from "@phosphor-icons/react";
import type { SoundToggleId } from "@renderer/utils/soundToggles";

interface Props {
  section: "alerts" | "sounds";
}

export const AppNotificationsSettings = observer(({ section }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const sync = () => {
    void settings.sync();
  };

  return (
    <Stack spacing={7.5} direction="column">
      {section === "alerts" && (
        <>
          {app.desktopNotifications.supported && (
            <SettingsSection
              title={t("notifications.desktopTitle")}
              description={t("notifications.desktopDescription")}
            >
              <SettingsToggleRow
                title={t("notifications.desktopEnable")}
                checked={app.desktopNotifications.enabled}
                onChange={(checked) =>
                  app.desktopNotifications.setEnabled(checked)
                }
              />
            </SettingsSection>
          )}

          <SettingsSection
            title={t("notifications.pushTitle")}
            description={t("notifications.pushDescriptionDesktop")}
          >
            <SettingsToggleRow
              title={t("notifications.enablePush")}
              checked={settings.pushEnabled}
              onChange={(checked) => {
                settings.setPushEnabled(checked);
                sync();
              }}
            />

            <SettingsToggleRow
              title={t("notifications.directMessages")}
              description={t("notifications.directMessagesDescription")}
              checked={settings.pushDirectMessages}
              disabled={!settings.pushEnabled}
              onChange={(checked) => {
                settings.setPushDirectMessages(checked);
                sync();
              }}
            />

            <SettingsToggleRow
              title={t("notifications.mentions")}
              description={t("notifications.mentionsDescription")}
              checked={settings.pushMentions}
              disabled={!settings.pushEnabled}
              onChange={(checked) => {
                settings.setPushMentions(checked);
                sync();
              }}
            />
          </SettingsSection>

          <Typography level="body-sm" textColor="muted">
            {t("notifications.dndSuppressNote")}
          </Typography>
        </>
      )}

      {section === "sounds" && (
        <SettingsSection>
          <SettingsToggleRow
            title={t("notifications.soundsEnable")}
            checked={app.sounds.enabled}
            onChange={(checked) => app.sounds.setEnabled(checked)}
          />

          {(
            [
              "message",
              "call_incoming",
              "call_outgoing",
              "call_connect",
              "call_disconnect",
              "call_decline",
              "user_join",
              "user_leave",
              "mute",
              "deafen",
              "ptt",
              "stream"
            ] as SoundToggleId[]
          ).map((id) => (
            <SettingsToggleRow
              key={id}
              title={t(`notifications.sounds.${id}`)}
              checked={app.sounds.isToggleEnabled(id)}
              disabled={!app.sounds.enabled}
              onChange={(checked) => app.sounds.setToggle(id, checked)}
              beforeSwitch={
                <IconButton
                  size="sm"
                  variant="plain"
                  aria-label={t("notifications.soundsPreview")}
                  onClick={() => app.sounds.preview(id)}
                >
                  <SpeakerHighIcon size={18} weight="fill" />
                </IconButton>
              }
            />
          ))}

          <Typography level="body-sm" textColor="muted">
            {t("notifications.soundsDndNote")}
          </Typography>
        </SettingsSection>
      )}
    </Stack>
  );
});
