import type { SettingsLocation } from "@components/Settings/Settings.types";
import { SettingsModalFrame } from "@components/Settings/SettingsModalFrame";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { getChannelSettingsCategories } from "./channelSettingsCategories";
import { ChannelSettingsIdentity } from "./ChannelSettingsIdentity";
import { ChannelInvitesSettings } from "./pages/ChannelInvitesSettings";
import { ChannelOverviewSettings } from "./pages/ChannelOverviewSettings";
import { ChannelForumSettings } from "./pages/ChannelForumSettings";
import { ChannelPermissionsSettings } from "./pages/ChannelPermissionsSettings";

interface Props {
  space: Space;
  channel: Channel;
  redirectTo?: string;
}

export const ChannelSettingsModal = observer(
  ({ space, channel, redirectTo }: Props) => {
    const { t } = useTranslation("space");

    const renderPage = ({ page }: SettingsLocation) => {
      if (page.id === "overview")
        return <ChannelOverviewSettings space={space} channel={channel} />;
      if (page.id === "forum")
        return <ChannelForumSettings space={space} channel={channel} />;
      if (page.id === "permissions")
        return <ChannelPermissionsSettings space={space} channel={channel} />;
      return <ChannelInvitesSettings space={space} channel={channel} />;
    };

    return (
      <SettingsModalFrame
        label={t("channels.settingsTitle")}
        categories={getChannelSettingsCategories(space, channel)}
        initialAddress={redirectTo}
        identity={<ChannelSettingsIdentity channel={channel} />}
        renderPage={renderPage}
      />
    );
  }
);
