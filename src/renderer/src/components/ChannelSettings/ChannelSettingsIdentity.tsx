import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { useSettings } from "@components/Settings/Settings.context";
import { SettingsIdentityCard } from "@components/Settings/SettingsIdentityCard";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Avatar } from "@mutualzz/ui-web";
import { ChannelType } from "@mutualzz/types";
import { FolderIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";

interface Props {
  channel: Channel;
}

const ICON_SIZE = 44;

export const ChannelSettingsIdentity = observer(({ channel }: Props) => {
  const { categories, navigate } = useSettings();
  const canOpenOverview = categories.some((category) =>
    category.pages.some((page) => page.id === "overview")
  );

  const icon =
    channel.icon && channel.iconUrl ? (
      <Avatar
        src={channel.iconUrl}
        size={ICON_SIZE}
        variant="plain"
        shape={channel.flags.has("RoundedIcon") ? "circle" : "square"}
      />
    ) : (
      <span
        aria-hidden
        css={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          width: ICON_SIZE,
          height: ICON_SIZE,
          borderRadius: 12,
          backgroundColor: mixTransparent(typographyColorVar("primary"), 8)
        }}
      >
        {channel.type === ChannelType.Category ? (
          <FolderIcon weight="fill" size={22} />
        ) : (
          <ChannelIcon type={channel.type} size={22} />
        )}
      </span>
    );

  return (
    <SettingsIdentityCard
      icon={icon}
      title={<ChannelName name={channel.name} spaceId={channel.spaceId} />}
      subtitle={
        channel.parent?.name ? (
          <ChannelName name={channel.parent.name} spaceId={channel.spaceId} />
        ) : undefined
      }
      onClick={canOpenOverview ? () => navigate("overview") : undefined}
    />
  );
});
