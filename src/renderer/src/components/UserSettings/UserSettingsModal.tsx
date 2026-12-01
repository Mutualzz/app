import { SettingsModalFrame } from "@components/Settings/SettingsModalFrame";
import { useTranslation } from "react-i18next";
import {
  userSettingsAliases,
  userSettingsCategories
} from "./userSettingsCategories";
import { UserSettingsFooter } from "./UserSettingsFooter";
import { UserSettingsIdentity } from "./UserSettingsIdentity";
import { DiscordImportReturn } from "./DiscordImportReturn";
import { renderUserSettingsPage } from "./UserSettingsPage";

interface Props {
  redirectTo?: string;
}

export const UserSettingsModal = ({ redirectTo }: Props) => {
  const { t } = useTranslation("settings");

  return (
    <SettingsModalFrame
      label={t("title")}
      categories={userSettingsCategories}
      initialAddress={redirectTo}
      aliases={userSettingsAliases}
      identity={
        <>
          <DiscordImportReturn />
          <UserSettingsIdentity />
        </>
      }
      footer={<UserSettingsFooter />}
      renderPage={renderUserSettingsPage}
    />
  );
};
