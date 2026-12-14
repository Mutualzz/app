import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { formatColor, type ColorLike } from "@mutualzz/ui-core";
import {
  Avatar,
  IconSlot,
  Paper,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { MicrophoneSlashIcon } from "@phosphor-icons/react";
import type { OverlayVoiceDisplay, OverlayVoiceMember } from "./types";

const STATUS_ICON_SIZE = 14;
const NEUTRAL_NAME_COLOR = "#99aab5";
const AVATAR_SIZES = { small: 24, large: 32 } as const;
const ROW_HEIGHTS = { small: 32, large: 40 } as const;
const NAME_PILL_ALPHA = 70;
const NAME_PILL_MAX_WIDTH = "12rem";

function OverlayVoiceMemberRow({
  member,
  display,
  floating
}: {
  member: OverlayVoiceMember;
  display: OverlayVoiceDisplay;
  floating: boolean;
}) {
  const { theme } = useTheme();
  const showName =
    display.names === "always" ||
    (display.names === "speaking" && member.speaking);

  const avatar = (
    <Avatar
      src={member.avatarUrl ?? undefined}
      size={AVATAR_SIZES[display.avatarSize]}
      style={{
        outline: member.speaking ? `2px solid ${theme.colors.success}` : "none"
      }}
    />
  );

  const name = showName && (
    <Typography
      flex={floating ? undefined : 1}
      maxWidth={floating ? NAME_PILL_MAX_WIDTH : undefined}
      whiteSpace="nowrap"
      overflow="hidden"
      textOverflow="ellipsis"
      level="label-sm"
      textColor={(member.nameColor ?? NEUTRAL_NAME_COLOR) as ColorLike}
    >
      {member.name}
    </Typography>
  );

  const statusIcons = [
    member.selfMuted && !member.spaceMuted && (
      <IconSlot key="self-muted" size={STATUS_ICON_SIZE}>
        <MicrophoneSlashIcon weight="fill" />
      </IconSlot>
    ),
    member.spaceMuted && (
      <IconSlot key="space-muted" size={STATUS_ICON_SIZE}>
        <MicrophoneSlashIcon weight="fill" color={theme.colors.danger} />
      </IconSlot>
    ),
    member.selfDeafened && (
      <IconSlot key="self-deafened" size={STATUS_ICON_SIZE}>
        <HeadphonesOffIcon weight="fill" />
      </IconSlot>
    ),
    member.spaceDeafened && (
      <IconSlot key="space-deafened" size={STATUS_ICON_SIZE}>
        <HeadphonesOffIcon weight="fill" color={theme.colors.danger} />
      </IconSlot>
    )
  ].filter(Boolean);

  if (floating) {
    return (
      <Stack
        direction="row"
        alignItems="center"
        height={ROW_HEIGHTS[display.avatarSize]}
        spacing={1.75}
      >
        {avatar}
        {(name || statusIcons.length > 0) && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.75}
            px={1}
            py={0.25}
            minWidth={0}
            css={{
              background: formatColor(theme.colors.background, {
                alpha: NAME_PILL_ALPHA,
                format: "hexa"
              }),
              borderRadius: 999
            }}
          >
            {name}
            {statusIcons}
          </Stack>
        )}
      </Stack>
    );
  }

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      height={ROW_HEIGHTS[display.avatarSize]}
      px={1}
      spacing={1.75}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.75}
        flex={1}
        minWidth={0}
      >
        {avatar}
        {name}
      </Stack>
      <Stack direction="row" alignItems="center" spacing={1.75}>
        {statusIcons}
      </Stack>
    </Stack>
  );
}

export function OverlayVoiceWidget({
  members,
  display,
  interactive
}: {
  members: OverlayVoiceMember[];
  display: OverlayVoiceDisplay;
  interactive: boolean;
}) {
  if (!interactive) {
    return (
      <Stack direction="column" spacing={0.5}>
        {members.map((member) => (
          <OverlayVoiceMemberRow
            key={member.userId}
            member={member}
            display={display}
            floating
          />
        ))}
      </Stack>
    );
  }

  return (
    <Paper
      variant="outlined"
      elevation={2}
      width={display.names === "never" ? undefined : "15rem"}
      borderRadius={8}
      p={1}
      direction="column"
      spacing={0.5}
    >
      {members.map((member) => (
        <OverlayVoiceMemberRow
          key={member.userId}
          member={member}
          display={display}
          floating={false}
        />
      ))}
    </Paper>
  );
}
