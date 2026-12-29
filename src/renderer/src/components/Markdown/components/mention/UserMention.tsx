import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { observer } from "mobx-react-lite";
import { useMarkdownSpaceId } from "@components/Markdown/MarkdownRenderer/MarkdownSpace.context";
import { type ReactNode, useEffect } from "react";
import { type Snowflake } from "@mutualzz/types";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { UserAvatar } from "@components/User/UserAvatar";
import { type RenderElementProps } from "slate-react";
import { useMenu } from "@contexts/ContextMenu.context";
import { UserProfilePopoutTrigger } from "@components/Profile/popout/UserProfilePopoutTrigger";
import { useTranslation } from "react-i18next";
import { LinkPill } from "./LinkPill";

interface Props {
  userId: Snowflake;
  attributes?: RenderElementProps["attributes"];
  children?: ReactNode;
}

export const UserMention = observer(
  ({ userId, attributes, children }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const { theme } = useTheme();
    const { openContextMenu } = useMenu();
    const spaceId = useMarkdownSpaceId();
    const space =
      spaceId === undefined
        ? app.spaces.active
        : spaceId
          ? app.spaces.get(spaceId)
          : null;

    const member = space?.members.get(userId);
    const user = app.users.get(userId);
    const isLoaded = !!user;

    useEffect(() => {
      if (app.isGatewayReady && !isLoaded) app.linkResolver.requestUser(userId);
    }, [app, app.isGatewayReady, isLoaded, userId]);

    if (!user)
      return (
        <LinkPill
          attributes={attributes}
          content={
            <Typography lineHeight={1} textColor="secondary">
              @{t(app.linkResolver.missingUserKey(userId))}
            </Typography>
          }
        >
          {children}
        </LinkPill>
      );

    return (
      <UserProfilePopoutTrigger
        user={user}
        placement="right"
        triggerCss={{ verticalAlign: -2.5 }}
      >
        <Stack
          {...attributes}
          contentEditable={false}
          spacing={0.75}
          px={0.5}
          inline
          css={{
            background: `${theme.colors.info}22`,
            borderRadius: 4,
            userSelect: "none",
            cursor: "pointer",
            "&:hover": {
              background: `${theme.colors.info}66`
            },
            overflow: "hidden"
          }}
          alignItems="center"
          onContextMenu={(e) =>
            openContextMenu(e, {
              type: "user",
              user,
              member
            })
          }
        >
          {children}
          <UserAvatar size={16} user={user} member={member} />
          <Typography
            lineHeight={1}
            css={{
              textAlign: "center",
              ":hover": { textDecoration: "underline" }
            }}
          >
            @
            <UserDisplayName
              userId={user.id}
              nameStyle={resolveNameStyle(member, user)}
            >
              {member?.displayName || user?.displayName || t("deletedUser")}
            </UserDisplayName>
          </Typography>
        </Stack>
      </UserProfilePopoutTrigger>
    );
  }
);
