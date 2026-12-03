import { InstallLinuxLibraries } from "@components/Modals/InstallLinuxLibraries";
import { SwitchRuntimeConfirm } from "@components/Modals/SwitchRuntimeConfirm";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { IDLE_THRESHOLD_OPTIONS } from "@mutualzz/client";
import { BADGE_COLOR_PRESETS } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { exportRuntimeHandoff } from "@utils/runtimeHandoff";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";

type RuntimeInfo = Awaited<ReturnType<typeof window.api.runtime.getInfo>>;

export const AppDesktopSettings = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const app = useAppStore();
  const settings = app.settings;
  const { openModal, closeModal } = useModal();
  const [launchAtLogin, setLaunchAtLogin] = useState(false);
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null);

  useEffect(() => {
    if (!isElectron || !window.api?.desktop?.getAutostart) return;
    void window.api.desktop.getAutostart().then(setLaunchAtLogin);
  }, []);

  useEffect(() => {
    if (!isElectron || !window.api?.runtime) return;
    void window.api.runtime
      .getInfo()
      .then(setRuntimeInfo)
      .catch(() => setRuntimeInfo(null));
  }, []);

  if (!settings || !isElectron) return null;

  const handleLaunchAtLogin = (checked: boolean) => {
    setLaunchAtLogin(checked);
    void window.api?.desktop?.setAutostart?.(checked).catch(() => {
      setLaunchAtLogin(!checked);
    });
  };

  const switchToNewRuntime = async () => {
    app.updater?.stopAutoChecker();
    try {
      await settings.sync();
      await window.api.runtime.switch("rust", exportRuntimeHandoff());
    } catch (error) {
      void app.updater?.startAutoChecker();
      const message = error instanceof Error ? error.message : String(error);
      toast.error(
        message.includes("Quit was cancelled")
          ? t("desktop.newRuntimeUnsaved")
          : t("desktop.newRuntimeFailed")
      );
      throw error;
    }
  };

  const openSwitchConfirm = () => {
    openModal(
      "switch-runtime",
      <SwitchRuntimeConfirm onConfirm={switchToNewRuntime} />
    );
  };

  const needsLinuxLibraries =
    runtimeInfo?.reason === "missing-libraries" && runtimeInfo.linuxInstall;
  const showRuntimeToggle = runtimeInfo?.canSwitch || needsLinuxLibraries;

  const handleNewRuntime = (checked: boolean) => {
    if (!checked) return;
    if (!needsLinuxLibraries || !runtimeInfo.linuxInstall) {
      openSwitchConfirm();
      return;
    }
    openModal(
      "install-linux-libraries",
      <InstallLinuxLibraries
        install={runtimeInfo.linuxInstall}
        onInstalled={(info) => {
          setRuntimeInfo(info);
          closeModal("install-linux-libraries");
          openSwitchConfirm();
        }}
      />
    );
  };

  return (
    <Stack spacing={7.5} direction="column">
      {showRuntimeToggle && (
        <SettingsSection>
          <SettingsToggleRow
            title={t("desktop.newRuntime")}
            description={t("desktop.newRuntimeDescription")}
            checked={false}
            onChange={handleNewRuntime}
          />
        </SettingsSection>
      )}
      <SettingsSection>
        <SettingsToggleRow
          title={t("desktop.launchAtLogin")}
          description={t("desktop.launchAtLoginDescription")}
          checked={launchAtLogin}
          onChange={handleLaunchAtLogin}
        />

        <SettingsSelectField
          title={t("notifications.idleTimeout")}
          description={t("notifications.idleTimeoutDescription")}
          value={settings.idleThresholdMs.toString()}
          onChange={(value) => {
            const idleThresholdMs = Number(value);
            settings.setIdleThresholdMs(idleThresholdMs);
            window.api.idle.setThreshold(idleThresholdMs);
          }}
          options={IDLE_THRESHOLD_OPTIONS.map((option) => ({
            value: String(option.ms),
            label: tCommon(option.labelKey, { count: option.count })
          }))}
        />

        <Stack spacing={1.25} direction="column">
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-md" fontWeight="bold">
              {t("desktop.badgeColor")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("desktop.badgeColorDescription")}
            </Typography>
          </Stack>
          <Stack direction="row" flexWrap="wrap" spacing={1}>
            {BADGE_COLOR_PRESETS.map((color) => (
              <Stack
                key={color}
                as="button"
                onClick={() => app.setBadgeColor(color)}
                alignItems="center"
                justifyContent="center"
                css={{
                  width: "2rem",
                  height: "2rem",
                  borderRadius: "50%",
                  background: color,
                  border:
                    app.badgeColor === color
                      ? `3px solid ${formatColor(theme.colors.neutral, {
                          alpha: 30,
                          format: "hexa"
                        })}`
                      : "2px solid transparent",
                  cursor: "pointer",
                  boxShadow:
                    app.badgeColor === color
                      ? `0 0 0 2px ${theme.colors.primary}`
                      : undefined
                }}
              />
            ))}
          </Stack>
        </Stack>
      </SettingsSection>
    </Stack>
  );
});
