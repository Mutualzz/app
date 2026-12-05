import { SettingsModalFrame } from "@components/Settings/SettingsModalFrame";
import type { Snowflake } from "@mutualzz/types";
import { useTranslation } from "react-i18next";
import {
  userSettingsAliases,
  userSettingsCategories
} from "./userSettingsCategories";
import { UserSettingsFooter } from "./UserSettingsFooter";
import { UserSettingsIdentity } from "./UserSettingsIdentity";
import { DiscordImportReturn } from "./DiscordImportReturn";
import { renderUserSettingsPage } from "./UserSettingsPage";
import { WhatsNewTargetContext } from "./WhatsNewTarget.context";

interface Props {
  redirectTo?: string;
  changelogId?: Snowflake;
}

export const UserSettingsModal = ({ redirectTo, changelogId }: Props) => {
  const { t } = useTranslation("settings");

  return (
    <WhatsNewTargetContext value={changelogId}>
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
    </WhatsNewTargetContext>
  );
};
