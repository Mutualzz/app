import {
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplySection
} from "@components/Message/MessageBase";
import { UserProfilePopoutTrigger } from "@components/Profile/popout/UserProfilePopoutTrigger";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import {
  type APIMessageInteraction,
  ApplicationCommandType
} from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";

interface Props {
  interaction: APIMessageInteraction;
  space?: Space | null;
  compact?: boolean;
}

const CommandName = styled("span")(({ theme }) => ({
  padding: `0 ${theme.spacing(0.75)}`,
  borderRadius: 4,
  fontWeight: 600,
  color: theme.colors.primary,
  background: formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
}));

interface InvokerNameProps {
  user?: User;
  member?: SpaceMember;
  name: string;
}

const InvokerName = observer(({ user, member, name }: InvokerNameProps) => {
  if (!user) return <span>{name}</span>;

  return (
    <UserProfilePopoutTrigger placement="right" user={user}>
      <span
        css={{
          cursor: "pointer",
          "&:hover": { textDecoration: "underline" }
        }}
      >
        <UserDisplayName
          userId={user.id}
          nameStyle={resolveNameStyle(member, user)}
        >
          {name}
        </UserDisplayName>
      </span>
    </UserProfilePopoutTrigger>
  );
});

export const CommandUsedLine = observer(
  ({ interaction, space, compact }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const {
      userId,
      commandName,
      commandType = ApplicationCommandType.Slash
    } = interaction;
    const user = app.users.get(userId);
    const member = space?.members.get(userId);
    const name =
      member?.displayName ??
      user?.displayName ??
      t(app.linkResolver.missingUserKey(userId));
    const isLoaded = !!user;

    useEffect(() => {
      if (app.isGatewayReady && !isLoaded) app.linkResolver.requestUser(userId);
    }, [app, app.isGatewayReady, isLoaded, userId]);

    return (
      <ReplySection>
        <ReplyConnectorArea>
          <ReplyConnectorLine />
        </ReplyConnectorArea>
        <ReplyContent css={{ cursor: "default" }}>
          {!compact && <UserAvatar user={user} member={member} size="sm" />}
          <Typography textColor="muted" level="body-xs">
            <Trans
              t={t}
              i18nKey="commands.used"
              values={{
                command:
                  commandType === ApplicationCommandType.Slash
                    ? `/${commandName}`
                    : commandName
              }}
              components={{
                name: <InvokerName user={user} member={member} name={name} />,
                command: <CommandName />
              }}
            />
          </Typography>
        </ReplyContent>
      </ReplySection>
    );
  }
);
