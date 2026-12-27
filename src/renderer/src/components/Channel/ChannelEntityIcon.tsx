import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { Avatar } from "@mutualzz/ui-web";
import type { IconProps } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { ChannelIcon } from "./ChannelIcon";

interface Props extends Pick<IconProps, "weight"> {
  channel: Channel;
  size?: number;
  voiceActive?: boolean;
}

export const ChannelEntityIcon = observer(
  ({ channel, size = 16, voiceActive, ...props }: Props) => {
    if (channel.iconEmoji)
      return <MessageReactionEmoji emoji={channel.iconEmoji} size={size} />;

    if (channel.spaceId && channel.iconUrl)
      return (
        <Avatar
          src={channel.iconUrl}
          size={size}
          variant="plain"
          shape={channel.flags.has("RoundedIcon") ? "circle" : "square"}
        />
      );

    return (
      <ChannelIcon
        type={channel.type}
        voiceActive={voiceActive}
        size={size}
        {...props}
      />
    );
  }
);
