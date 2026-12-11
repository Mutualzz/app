import { RoleIcon } from "@components/Role/RoleIcon";
import {
  UserDisplayName,
  withRoleNameStyle
} from "@components/User/UserDisplayName";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { MessageLike } from "@stores/objects/Message";
import type { Space } from "@stores/objects/Space";
import {
  getMessageAuthorColor,
  isSystemMessageType,
  isSystemUser
} from "@mutualzz/client";
import { observer } from "mobx-react-lite";
import type { ColorLike } from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import { useAppStore } from "@hooks/useStores";
import { UserProfilePopoutTrigger } from "../Profile/popout/UserProfilePopoutTrigger";

interface Props {
  message: MessageLike;
  space?: Space | null;
}

export const MessageAuthor = observer(({ message, space }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const author = message.author;
  if (!author) {
    return <Typography>{t("unknown")}</Typography>;
  }

  if (isSystemUser(author) && !isSystemMessageType(message.type)) {
    return <Typography>{t("unknown")}</Typography>;
  }

  const member = space?.members.get(message.authorId) || null;
  const primaryTextColor = theme.typography.colors.primary || "#dbdee1";
  const nameColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor,
    roleColor: member?.highestRole?.color,
    accentColor: app.users.get(author.id)?.accentColor ?? author.accentColor
  }) as ColorLike;
  const displayName = member ? member.displayName : author.displayName;
  const pronouns = author.pronouns;

  return (
    <UserProfilePopoutTrigger placement="right" user={author}>
      <Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
        <Typography
          css={{
            cursor: "pointer",
            ":hover": {
              textDecoration: "underline"
            }
          }}
          textColor={nameColor}
        >
          <UserDisplayName
            userId={author.id}
            nameStyle={withRoleNameStyle(
              app.settings?.showRoleColorsInMessages
                ? member?.highestRole?.nameStyle
                : null,
              member?.displayNameStyle ??
                app.users.get(author.id)?.displayNameStyle ??
                author.displayNameStyle,
              !!member?.highestRole?.overridesMemberStyle
            )}
            fallbackColor={String(nameColor)}
          >
            {displayName}
          </UserDisplayName>
        </Typography>
        <RoleIcon role={member?.iconRole} />
        {pronouns ? (
          <>
            <Typography level="body-sm" textColor="muted">
              ·
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {pronouns}
            </Typography>
          </>
        ) : null}
      </Stack>
    </UserProfilePopoutTrigger>
  );
});
