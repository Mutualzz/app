import { UserTypingTrio } from "@components/UserTypingTrio";
import {
  nameClipCss,
  resolveNameStyle,
  UserDisplayName,
  withRoleNameStyle
} from "@components/User/UserDisplayName";
import { Paper } from "@components/Paper";
import { RoleIcon } from "@components/Role/RoleIcon";
import { UserProfilePopoutTrigger } from "@components/Profile/popout/UserProfilePopoutTrigger";
import { BotTag } from "@components/User/BotTag";
import { UserAvatar } from "@components/User/UserAvatar";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import type { ColorLike } from "@mutualzz/ui-core";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { CrownSimpleIcon, ScrollIcon, TimerIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";
import {
  CosmeticNameplate,
  nameplateRowCss
} from "@components/Cosmetics/CosmeticNameplate";

interface Props {
  member: SpaceMember;
  isOwner?: boolean;
}

export const MemberListItem = observer(({ member, isOwner }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const [hovered, setHovered] = useState(false);
  const { theme } = useTheme();
  const { openContextMenu } = useMenu();

  const nameColor: ColorLike =
    (member.highestRole?.color as ColorLike) ??
    (hovered ? theme.typography.colors.primary : "#99aab5");

  const presence = app.presence.get(member.userId);

  const channelId = app.channels.activeId;

  const viewer = member.space?.members.me;
  const showTimeout =
    member.isTimedOut &&
    !!viewer &&
    (viewer.userId === member.userId ||
      viewer.hasPermission("ModerateMembers"));

  return (
    <UserProfilePopoutTrigger
      user={member.user!}
      member={member}
      placement="left"
      fullWidth
    >
      <Paper
        maxWidth={224}
        onMouseOver={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        variant={hovered ? "soft" : "plain"}
        borderRadius={8}
        direction="row"
        alignItems="center"
        spacing={1.75}
        width="100%"
        p={1}
        onContextMenu={(e) =>
          openContextMenu(e, {
            type: "user",
            space: member.space,
            member,
            user: member.user!
          })
        }
        css={{
          ...nameplateRowCss,
          cursor: "pointer",
          ...(presence &&
            presence.status === "offline" &&
            !hovered && {
              opacity: 0.5
            })
        }}
      >
        <CosmeticNameplate
          userId={member.userId}
          member={member}
          hovered={hovered}
        />
        <UserAvatar user={member.user} member={member} badge />
        <Stack direction="column" minWidth={0} flex={1} spacing={0.35}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.75}
            minWidth={0}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              flex={1}
              minWidth={0}
            >
              <Typography
                flex="0 1 auto"
                minWidth={0}
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
                css={nameClipCss}
                level="label-sm"
                textColor={nameColor}
              >
                <UserDisplayName
                  userId={member.userId}
                  nameStyle={withRoleNameStyle(
                    member.highestRole?.nameStyle,
                    resolveNameStyle(member, member.user),
                    !!member.highestRole?.overridesMemberStyle
                  )}
                  fallbackColor={String(nameColor)}
                >
                  {member.displayName}
                </UserDisplayName>
              </Typography>
              <BotTag user={member.user} />
              <RoleIcon role={member.iconRole} size="1.1em" />
              {channelId &&
                member.userId &&
                app.typing.isUserTyping(channelId, member.userId) && (
                  <UserTypingTrio user={member.user} member={member} />
                )}
            </Stack>
            {isOwner && (
              <Tooltip content={t("owner")}>
                <IconSlot size={14}>
                  <CrownSimpleIcon weight="fill" color={theme.colors.warning} />
                </IconSlot>
              </Tooltip>
            )}
            {showTimeout && member.timeoutUntil && (
              <Tooltip
                content={tSpace("moderation.timedOutUntil", {
                  date: dayjs(member.timeoutUntil).format("MMM D, YYYY h:mm A")
                })}
              >
                <IconSlot size={14}>
                  <TimerIcon weight="fill" color={theme.colors.danger} />
                </IconSlot>
              </Tooltip>
            )}
            {member.showsPendingRulesBadge && (
              <Tooltip content={tSpace("moderation.pendingRules")}>
                <IconSlot size={14}>
                  <ScrollIcon weight="fill" color={theme.colors.warning} />
                </IconSlot>
              </Tooltip>
            )}
          </Stack>
          {presence && (
            <SmallActivityStatus userId={member.userId} presence={presence} />
          )}
        </Stack>
      </Paper>
    </UserProfilePopoutTrigger>
  );
});
