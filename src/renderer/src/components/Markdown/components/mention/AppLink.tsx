import type { ParsedAppUrl } from "@utils/appUrl";
import { BotInviteLink } from "./BotInviteLink";
import { ChangelogLink } from "./ChangelogLink";
import { ChannelLink } from "./ChannelLink";
import { EventLink } from "./EventLink";
import { type LinkPillSlateProps } from "./LinkPill";
import { PostLink } from "./PostLink";
import { ProfileLink } from "./ProfileLink";
import { SpaceLink } from "./SpaceLink";

interface Props extends LinkPillSlateProps {
  link: ParsedAppUrl;
}

export const AppLink = ({ link, ...slateProps }: Props) => {
  switch (link.type) {
    case "channel":
      return (
        <ChannelLink
          channelId={link.channelId}
          messageId={link.messageId}
          isDM={link.isDM}
          {...slateProps}
        />
      );
    case "space":
      return <SpaceLink spaceId={link.spaceId} {...slateProps} />;
    case "post":
      return <PostLink postId={link.postId} {...slateProps} />;
    case "changelog":
      return <ChangelogLink changelogId={link.changelogId} {...slateProps} />;
    case "event":
      return (
        <EventLink
          spaceId={link.spaceId}
          eventId={link.eventId}
          {...slateProps}
        />
      );
    case "botInvite":
      return (
        <BotInviteLink
          invite={link.invite}
          search={link.search}
          {...slateProps}
        />
      );
    case "profile":
      return (
        <ProfileLink
          username={link.username}
          spaceId={link.spaceId}
          {...slateProps}
        />
      );
  }
};
