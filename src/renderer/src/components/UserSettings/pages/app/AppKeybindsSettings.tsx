import { KeyboardShortcutsSettings } from "@components/UserSettings/KeyboardShortcutsSettings";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppKeybindsSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();

  if (!isElectron) return null;

  return (
    <Stack spacing={7.5} direction="column">
      <SettingsSection>
        <SettingsToggleRow
          title={t("keybinds.voiceEverywhere.title")}
          description={t("keybinds.voiceEverywhere.description")}
          checked={app.voiceShortcutsWorkEverywhere}
          onChange={app.setVoiceShortcutsWorkEverywhere}
        />
        <KeyboardShortcutsSettings />
      </SettingsSection>
    </Stack>
  );
});
