import { ActiveSessionsSettings } from "@components/UserSettings/ActiveSessionsSettings";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";

export const UserSessionsSettings = observer(() => {
  return (
    <Stack direction="column">
      <SettingsSection>
        <ActiveSessionsSettings />
      </SettingsSection>
    </Stack>
  );
});
