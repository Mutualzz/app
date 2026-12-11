import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import type { ColorLike } from "@mutualzz/ui-core";
import {
  Avatar,
  IconButton,
  IconSlot,
  Paper,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  HeadphonesIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon
} from "@phosphor-icons/react";
import type {
  OverlayAction,
  OverlayLabels,
  OverlayVoiceControls,
  OverlayVoiceDisplay,
  OverlayVoiceMember,
  OverlayVoiceSnapshot
} from "./types";

const STATUS_ICON_SIZE = 14;
const NEUTRAL_NAME_COLOR = "#99aab5";
const AVATAR_SIZES = { small: 24, large: 32 } as const;
const ROW_HEIGHTS = { small: 32, large: 40 } as const;

function OverlayVoiceMemberRow({
  member,
  display
}: {
  member: OverlayVoiceMember;
  display: OverlayVoiceDisplay;
}) {
  const { theme } = useTheme();
  const showName =
    display.names === "always" ||
    (display.names === "speaking" && member.speaking);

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
        <Avatar
          src={member.avatarUrl ?? undefined}
          size={AVATAR_SIZES[display.avatarSize]}
          style={{
            outline: member.speaking
              ? `2px solid ${theme.colors.success}`
              : "none"
          }}
        />
        {showName && (
          <Typography
            flex={1}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
            level="label-sm"
            textColor={(member.nameColor ?? NEUTRAL_NAME_COLOR) as ColorLike}
          >
            {member.name}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" alignItems="center" spacing={1.75}>
        {member.selfMuted && !member.spaceMuted && (
          <IconSlot size={STATUS_ICON_SIZE}>
            <MicrophoneSlashIcon weight="fill" />
          </IconSlot>
        )}
        {member.spaceMuted && (
          <IconSlot size={STATUS_ICON_SIZE}>
            <MicrophoneSlashIcon weight="fill" color={theme.colors.danger} />
          </IconSlot>
        )}
        {member.selfDeafened && (
          <IconSlot size={STATUS_ICON_SIZE}>
            <HeadphonesOffIcon weight="fill" />
          </IconSlot>
        )}
        {member.spaceDeafened && (
          <IconSlot size={STATUS_ICON_SIZE}>
            <HeadphonesOffIcon weight="fill" color={theme.colors.danger} />
          </IconSlot>
        )}
      </Stack>
    </Stack>
  );
}

function OverlayVoiceControlsRow({
  controls,
  labels,
  onAction
}: {
  controls: OverlayVoiceControls;
  labels: OverlayLabels | null;
  onAction: (action: OverlayAction) => void;
}) {
  const { theme } = useTheme();
  const iconColor = theme.typography.colors.primary;

  return (
    <Stack direction="row" justifyContent="center" spacing={0.25} pt={0.5}>
      <IconButton
        variant="plain"
        color={iconColor}
        aria-label={controls.muted ? labels?.unmute : labels?.mute}
        onClick={() => onAction({ type: "toggleMute" })}
      >
        {controls.muted ? (
          <MicrophoneSlashIcon
            weight="fill"
            color={controls.spaceMuted ? theme.colors.danger : undefined}
          />
        ) : (
          <MicrophoneIcon weight="fill" />
        )}
      </IconButton>
      <IconButton
        variant="plain"
        color={iconColor}
        aria-label={controls.deafened ? labels?.undeafen : labels?.deafen}
        onClick={() => onAction({ type: "toggleDeafen" })}
      >
        {controls.deafened ? (
          <HeadphonesOffIcon
            weight="fill"
            color={controls.spaceDeafened ? theme.colors.danger : undefined}
          />
        ) : (
          <HeadphonesIcon weight="fill" />
        )}
      </IconButton>
      <IconButton
        variant="plain"
        color={iconColor}
        aria-label={labels?.disconnect}
        onClick={() => onAction({ type: "disconnect" })}
      >
        <PhoneIcon weight="fill" css={{ transform: "rotate(135deg)" }} />
      </IconButton>
    </Stack>
  );
}

export function OverlayVoiceWidget({
  voice,
  members,
  display,
  interactive,
  labels,
  onAction
}: {
  voice: OverlayVoiceSnapshot;
  members: OverlayVoiceMember[];
  display: OverlayVoiceDisplay;
  interactive: boolean;
  labels: OverlayLabels | null;
  onAction: (action: OverlayAction) => void;
}) {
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
      {voice.channelName && (
        <Typography level="label-xs" textColor="secondary" px={1}>
          {voice.channelName}
        </Typography>
      )}
      {members.map((member) => (
        <OverlayVoiceMemberRow
          key={member.userId}
          member={member}
          display={display}
        />
      ))}
      {interactive && (
        <OverlayVoiceControlsRow
          controls={voice.controls}
          labels={labels}
          onAction={onAction}
        />
      )}
    </Paper>
  );
}
