import { useSettings } from "@components/Settings/Settings.context";
import { SettingsIdentityCard } from "@components/Settings/SettingsIdentityCard";
import { UserAvatar } from "@components/User/UserAvatar";
import { UserDisplayName } from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";

export const UserSettingsIdentity = observer(() => {
  const app = useAppStore();
  const { navigate } = useSettings();
  const account = app.account;

  if (!account) return null;

  return (
    <SettingsIdentityCard
      icon={<UserAvatar user={account} size={44} disableContextMenu />}
      title={
        <UserDisplayName
          userId={account.id}
          nameStyle={app.users.get(account.id)?.displayNameStyle}
        >
          {account.displayName}
        </UserDisplayName>
      }
      subtitle={`@${account.username}`}
      accentColor={account.accentColor}
      onClick={() => navigate("profile")}
    />
  );
});
