import { UserAvatar } from "@components/User/UserAvatar";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { CaretRightIcon, IdentificationCardIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  username: string;
  spaceId?: Snowflake;
}

export const ProfileLink = observer(
  ({ username, spaceId, attributes, children }: Props) => {
    const app = useAppStore();
    const navigate = useNavigate();
    const { openContextMenu } = useMenu();
    const user = app.users.findByUsername(username);
    const member =
      user && spaceId
        ? app.spaces.get(spaceId)?.members.get(user.id)
        : undefined;
    const isLoaded = !!user;

    useEffect(() => {
      if (app.isGatewayReady && !isLoaded)
        app.linkResolver.requestUser(username);
    }, [app, app.isGatewayReady, isLoaded, username]);

    return (
      <LinkPill
        attributes={attributes}
        onOpen={() =>
          navigate({
            to: "/users/$username",
            params: { username },
            search: spaceId ? { spaceId } : {}
          })
        }
        onContextMenu={(event) => {
          if (user) openContextMenu(event, { type: "user", user, member });
        }}
        content={
          <>
            {user && <UserAvatar user={user} member={member} size={16} />}
            <Typography lineHeight={1}>
              {member?.displayName || user?.displayName || username}
            </Typography>
            <CaretRightIcon size={10} />
            <IdentificationCardIcon weight="fill" size={14} />
          </>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
