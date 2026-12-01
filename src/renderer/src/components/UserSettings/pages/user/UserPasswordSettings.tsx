import { ChangePassword } from "@components/Modals/ChangePassword";
import {
  SettingsActionRow,
  SettingsSection
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useTranslation } from "react-i18next";

export const UserPasswordSettings = () => {
  const { t } = useTranslation("settings");
  const { openModal } = useModal();

  return (
    <SettingsSection>
      <SettingsActionRow
        title={t("account.password")}
        actionLabel={t("account.changePassword")}
        onClick={() => openModal("change-password", <ChangePassword />)}
      />
    </SettingsSection>
  );
};
