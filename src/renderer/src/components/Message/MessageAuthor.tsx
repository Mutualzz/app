import { missingAuthorKey } from "@utils/missingAuthor";
import { RoleIcon } from "@components/Role/RoleIcon";
import { Tooltip } from "@components/Tooltip";
import { BotTag } from "@components/User/BotTag";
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
import { formatColor, styled, type ColorLike } from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import { useAppStore } from "@hooks/useStores";
import { UserProfilePopoutTrigger } from "../Profile/popout/UserProfilePopoutTrigger";

const OriginalPosterBadge = styled("span")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  height: 16,
  padding: `0 ${theme.spacing(1)}`,
  borderRadius: 4,
  fontSize: "0.65rem",
  fontWeight: 700,
  letterSpacing: "0.02em",
  color: theme.colors.primary,
  background: formatColor(theme.colors.primary, { alpha: 18, format: "hexa" }),
  flexShrink: 0
}));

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
    return <Typography>{t(missingAuthorKey(message))}</Typography>;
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
  const channel = message.channel;
  const isOriginalPoster =
    !!channel?.isForumPost && channel.thread?.ownerId === message.authorId;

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
        <BotTag user={author} />
        <RoleIcon role={member?.iconRole} />
        {isOriginalPoster && (
          <Tooltip content={t("forum.originalPoster")}>
            <OriginalPosterBadge>
              {t("forum.originalPosterShort")}
            </OriginalPosterBadge>
          </Tooltip>
        )}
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
