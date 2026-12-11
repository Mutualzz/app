import { Button } from "@components/Button";
import {
  SettingsActionRow,
  SettingsSection,
  SettingsSelectField,
  SettingsSliderField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { usePhysicalHotkeyRecorder } from "@hooks/usePhysicalHotkeyRecorder";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import type {
  OverlayToastFilter,
  OverlayVoiceAvatarSize,
  OverlayVoiceMembersFilter,
  OverlayVoiceNameDisplay
} from "@renderer/overlay/types";
import { formatForDisplay } from "@tanstack/react-hotkeys";
import { normalizeKeyboardShortcut } from "@utils/keyboardShortcuts";
import {
  DEFAULT_OVERLAY_SETTINGS,
  isOverlaySupported,
  OVERLAY_TOAST_FILTERS,
  OVERLAY_VOICE_AVATAR_SIZES,
  OVERLAY_VOICE_MEMBERS_FILTERS,
  OVERLAY_VOICE_NAME_DISPLAYS
} from "@utils/overlay";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const OverlayHotkeyRow = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { hotkey } = app.overlay;

  const recorder = usePhysicalHotkeyRecorder({
    ignoreInputs: false,
    onRecord: (recordedHotkey) =>
      app.setOverlaySettings({
        hotkey: recordedHotkey ? normalizeKeyboardShortcut(recordedHotkey) : ""
      })
  });

  const isCustomized = hotkey !== DEFAULT_OVERLAY_SETTINGS.hotkey;

  const displayedHotkey = () => {
    if (recorder.isRecording) {
      return recorder.recordedHotkey
        ? formatForDisplay(recorder.recordedHotkey)
        : t("keybinds.pressKey");
    }
    return hotkey.trim() ? formatForDisplay(hotkey) : t("keybinds.disabled");
  };

  return (
    <Stack direction="column" spacing={1}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
      >
        <Stack direction="column" spacing={0.5} minWidth={0} flex={1}>
          <Typography level="body-md" fontWeight="bold">
            {t("overlay.hotkey")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("overlay.hotkeyDescription")}
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography
            level="body-sm"
            textColor={recorder.isRecording ? "primary" : "muted"}
            css={{ minWidth: "6rem", textAlign: "right" }}
          >
            {displayedHotkey()}
          </Typography>
          <Button
            variant={recorder.isRecording ? "solid" : "soft"}
            color={recorder.isRecording ? "primary" : "neutral"}
            size="sm"
            onClick={() =>
              recorder.isRecording
                ? recorder.cancelRecording()
                : recorder.startRecording()
            }
          >
            {recorder.isRecording ? t("keybinds.cancel") : t("keybinds.edit")}
          </Button>
          {isCustomized && !recorder.isRecording && (
            <Button
              variant="plain"
              size="sm"
              onClick={() => app.resetOverlayHotkey()}
            >
              {t("keybinds.reset")}
            </Button>
          )}
        </Stack>
      </Stack>
      <Typography level="body-xs" textColor="muted">
        {t("keybinds.clearHint")}
      </Typography>
    </Stack>
  );
});

export const AppOverlaySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const {
    enabled,
    opacity,
    toasts,
    voiceActivityToasts,
    voiceMembers,
    voiceNames,
    voiceAvatarSize
  } = app.overlay;

  if (!isOverlaySupported) return null;

  return (
    <Stack spacing={7.5} direction="column">
      <SettingsSection>
        <SettingsToggleRow
          title={t("overlay.enable")}
          description={t("overlay.enableDescription")}
          checked={enabled}
          onChange={(checked) => app.setOverlaySettings({ enabled: checked })}
        />
      </SettingsSection>
      <SettingsSection>
        <OverlayHotkeyRow />
        <SettingsSliderField
          title={t("overlay.opacity")}
          value={Math.round(opacity * 100)}
          min={20}
          max={100}
          step={5}
          formatValueLabel={(value) => `${value}%`}
          onChange={(value) => app.setOverlaySettings({ opacity: value / 100 })}
        />
        <SettingsSelectField
          title={t("overlay.toasts")}
          description={t("overlay.toastsDescription")}
          value={toasts}
          onChange={(value) =>
            app.setOverlaySettings({ toasts: value as OverlayToastFilter })
          }
          options={OVERLAY_TOAST_FILTERS.map((filter) => ({
            value: filter,
            label: t(`overlay.toastFilters.${filter}`)
          }))}
        />
        <SettingsToggleRow
          title={t("overlay.voiceActivity")}
          description={t("overlay.voiceActivityDescription")}
          checked={voiceActivityToasts}
          onChange={(checked) =>
            app.setOverlaySettings({ voiceActivityToasts: checked })
          }
        />
        <SettingsActionRow
          title={t("overlay.positions")}
          description={t("overlay.positionsDescription")}
          actionLabel={t("overlay.resetPositions")}
          onClick={() => window.api.overlay.resetPositions()}
        />
      </SettingsSection>
      <SettingsSection title={t("overlay.voiceWidget")}>
        <SettingsSelectField
          title={t("overlay.voiceMembers")}
          value={voiceMembers}
          onChange={(value) =>
            app.setOverlaySettings({
              voiceMembers: value as OverlayVoiceMembersFilter
            })
          }
          options={OVERLAY_VOICE_MEMBERS_FILTERS.map((filter) => ({
            value: filter,
            label: t(`overlay.voiceMembersOptions.${filter}`)
          }))}
        />
        <SettingsSelectField
          title={t("overlay.voiceNames")}
          value={voiceNames}
          onChange={(value) =>
            app.setOverlaySettings({
              voiceNames: value as OverlayVoiceNameDisplay
            })
          }
          options={OVERLAY_VOICE_NAME_DISPLAYS.map((display) => ({
            value: display,
            label: t(`overlay.voiceNamesOptions.${display}`)
          }))}
        />
        <SettingsSelectField
          title={t("overlay.voiceAvatarSize")}
          value={voiceAvatarSize}
          onChange={(value) =>
            app.setOverlaySettings({
              voiceAvatarSize: value as OverlayVoiceAvatarSize
            })
          }
          options={OVERLAY_VOICE_AVATAR_SIZES.map((size) => ({
            value: size,
            label: t(`overlay.voiceAvatarSizes.${size}`)
          }))}
        />
      </SettingsSection>
    </Stack>
  );
});
