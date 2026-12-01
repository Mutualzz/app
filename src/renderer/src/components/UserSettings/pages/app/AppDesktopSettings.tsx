import { useAppStore } from "@hooks/useStores";
import { IDLE_THRESHOLD_OPTIONS } from "@mutualzz/client";
import { BADGE_COLOR_PRESETS } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";

export const AppDesktopSettings = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const app = useAppStore();
  const settings = app.settings;
  const [launchAtLogin, setLaunchAtLogin] = useState(false);

  useEffect(() => {
    if (!isElectron || !window.api?.desktop?.getAutostart) return;
    void window.api.desktop.getAutostart().then(setLaunchAtLogin);
  }, []);

  if (!settings || !isElectron) return null;

  const handleLaunchAtLogin = (checked: boolean) => {
    setLaunchAtLogin(checked);
    void window.api?.desktop?.setAutostart?.(checked).catch(() => {
      setLaunchAtLogin(!checked);
    });
  };

  return (
    <Stack spacing={7.5} direction="column">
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
