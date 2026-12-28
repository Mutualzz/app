import { missingAuthorKey } from "@utils/missingAuthor";
import { observer } from "mobx-react-lite";
import {
  MessageBase,
  MessageContent,
  MessageInfo
} from "@components/Message/MessageBase";
import {
  Message as MessageObject,
  type MessageLike
} from "@stores/objects/Message";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { UserProfilePopoutTrigger } from "@components/Profile/popout/UserProfilePopoutTrigger";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { MemberTimeout } from "@components/Modals/MemberTimeout";
import { Button, IconSlot, Link, Stack, Typography } from "@mutualzz/ui-web";
import { EyeIcon, ShieldWarningIcon } from "@phosphor-icons/react";
import { AUTOMOD_TIMEOUT_OPTIONS, autoModAlertOf } from "@mutualzz/client";
import { AutoModTriggerType } from "@mutualzz/types";
import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { useTranslation } from "react-i18next";
import type { MouseEvent } from "react";

interface Props {
  message: MessageLike;
}

interface AlertProps extends Props {
  onContextMenu?: (event: MouseEvent) => void;
}

const CHANNEL_TOKEN = "\u2063channel\u2063";
const SPAM_CHECK_KEYS = [
  "repeatedMessages",
  "linkFloods",
  "mentionRaids",
  "fastFlooding"
];

export const AutoModNotice = observer(({ message }: Props) => {
  const { t } = useTranslation("chat");

  return (
    <MessageBase header system highlight>
      <MessageInfo>
        <IconSlot size={20} color="danger">
          <ShieldWarningIcon weight="fill" />
        </IconSlot>
      </MessageInfo>
      <MessageContent>
        <Typography level="body-sm" fontWeight="bold">
          {t("system.automod.blockedTitle")}
        </Typography>
        {message.content && (
          <Typography level="body-sm" textColor="secondary">
            {message.content}
          </Typography>
        )}
        <Stack direction="row" alignItems="center" spacing={0.75} pt={0.5}>
          <IconSlot size={14}>
            <EyeIcon />
          </IconSlot>
          <Typography level="label-xs" textColor="secondary">
            {t("system.ephemeralOnlyYou")}
          </Typography>
          {message instanceof MessageObject && (
            <Link textColor="accent" onClick={() => message.dismiss()}>
              {t("system.dismissMessage")}
            </Link>
          )}
        </Stack>
      </MessageContent>
    </MessageBase>
  );
});

export const AutoModAlert = observer(
  ({ message, onContextMenu }: AlertProps) => {
    const { t } = useTranslation("chat");
    const { t: tSpace } = useTranslation("space");
    const app = useAppStore();
    const { openModal } = useModal();
    const alert = "embeds" in message ? autoModAlertOf(message) : null;
    if (!alert) return null;

    const space = message.space;
    const author = message.author;
    const member =
      message.member ?? (author ? space?.members.get(author.id) : undefined);
    const me = space?.members.me;
    const canTimeout =
      !!member &&
      !!me &&
      member.id !== app.account?.id &&
      me.hasPermission("ModerateMembers");

    const alertChannel = alert.channelId
      ? app.channels.get(alert.channelId)
      : undefined;

    const renderTitle = () => {
      if (alert.source !== "message") {
        return t(
          alert.blocked
            ? "system.automod.alertBlockedElsewhere"
            : "system.automod.alertFlaggedElsewhere",
          { source: t(`system.automod.sources.${alert.source}`) }
        );
      }

      const [beforeChannel, afterChannel = ""] = t(
        alert.blocked
          ? "system.automod.alertBlocked"
          : "system.automod.alertFlagged",
        { channel: CHANNEL_TOKEN }
      ).split(CHANNEL_TOKEN);

      return (
        <>
          {beforeChannel}
          {alertChannel ? (
            <ChannelName
              name={alertChannel.name}
              spaceId={space?.id}
              prefix="#"
            />
          ) : (
            t("unknown")
          )}
          {afterChannel}
        </>
      );
    };

    const matched =
      alert.triggerType === AutoModTriggerType.Spam &&
      alert.matchedKeyword &&
      SPAM_CHECK_KEYS.includes(alert.matchedKeyword)
        ? tSpace(`automod.editor.spamCheck.${alert.matchedKeyword}.title`)
        : alert.matchedKeyword;

    const timeoutOption = alert.timeoutSeconds
      ? AUTOMOD_TIMEOUT_OPTIONS.find(
          (option) => option.seconds === alert.timeoutSeconds
        )
      : undefined;

    const authorName =
      member?.displayName ??
      author?.displayName ??
      author?.username ??
      t(missingAuthorKey(message));

    return (
      <MessageBase header system onContextMenu={onContextMenu}>
        <MessageInfo>
          <IconSlot size={20} color={alert.blocked ? "danger" : "warning"}>
            <ShieldWarningIcon weight="fill" />
          </IconSlot>
        </MessageInfo>
        <MessageContent>
          <Typography level="body-sm" textColor="secondary">
            {renderTitle()}
          </Typography>
          <Paper
            direction="column"
            borderRadius={8}
            p={1.5}
            mt={0.75}
            spacing={1}
            maxWidth={520}
          >
            {author && (
              <UserProfilePopoutTrigger
                placement="right"
                user={author}
                member={member}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  css={{ cursor: "pointer", width: "fit-content" }}
                >
                  <UserAvatar user={author} member={member} size="sm" />
                  <Typography level="body-sm" fontWeight="bold">
                    <UserDisplayName
                      userId={author.id}
                      nameStyle={resolveNameStyle(member, author)}
                    >
                      {authorName}
                    </UserDisplayName>
                  </Typography>
                </Stack>
              </UserProfilePopoutTrigger>
            )}
            {message.content && (
              <MarkdownRenderer
                value={message.content}
                spaceId={space?.id ?? null}
              />
            )}
            <Stack direction="row" flexWrap="wrap" spacing={1.5}>
              <Typography level="label-xs" textColor="secondary">
                {t("system.automod.rule")}: {alert.ruleName}
              </Typography>
              {matched && (
                <Typography level="label-xs" textColor="secondary">
                  {t("system.automod.matched")}: {matched}
                </Typography>
              )}
              {timeoutOption && (
                <Typography level="label-xs" color="danger">
                  {t("system.automod.timedOut", {
                    duration: tSpace(
                      `moderation.timeoutDurations.${timeoutOption.key}`
                    )
                  })}
                </Typography>
              )}
            </Stack>
            <Stack direction="row" spacing={1}>
              {canTimeout && member && (
                <Button
                  size="sm"
                  variant="soft"
                  color="danger"
                  onClick={() =>
                    openModal(
                      `timeout-member-${member.id}`,
                      <MemberTimeout member={member} />
                    )
                  }
                >
                  {t("system.automod.timeOut")}
                </Button>
              )}
              {author && (
                <UserProfilePopoutTrigger
                  placement="right"
                  user={author}
                  member={member}
                >
                  <Button size="sm" variant="soft" color="neutral">
                    {t("system.automod.viewProfile")}
                  </Button>
                </UserProfilePopoutTrigger>
              )}
            </Stack>
          </Paper>
        </MessageContent>
      </MessageBase>
    );
  }
);
