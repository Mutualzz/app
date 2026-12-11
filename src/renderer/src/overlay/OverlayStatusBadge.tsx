import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { IconSlot, Paper, useTheme } from "@mutualzz/ui-web";
import { MicrophoneIcon, MicrophoneSlashIcon } from "@phosphor-icons/react";
import type { OverlayVoiceControls } from "./types";

const BADGE_ICON_SIZE = 20;

export function hasOverlayStatus(controls: OverlayVoiceControls) {
  return controls.muted || controls.deafened || controls.pushToTalkActive;
}

export function OverlayStatusBadge({
  controls
}: {
  controls: OverlayVoiceControls;
}) {
  const { theme } = useTheme();

  return (
    <Paper
      variant="outlined"
      elevation={2}
      borderRadius={8}
      p={1}
      direction="row"
      alignItems="center"
      spacing={1}
    >
      {controls.pushToTalkActive && !controls.muted && (
        <IconSlot size={BADGE_ICON_SIZE}>
          <MicrophoneIcon weight="fill" color={theme.colors.success} />
        </IconSlot>
      )}
      {controls.muted && (
        <IconSlot size={BADGE_ICON_SIZE}>
          <MicrophoneSlashIcon
            weight="fill"
            color={controls.spaceMuted ? theme.colors.danger : undefined}
          />
        </IconSlot>
      )}
      {controls.deafened && (
        <IconSlot size={BADGE_ICON_SIZE}>
          <HeadphonesOffIcon
            weight="fill"
            color={controls.spaceDeafened ? theme.colors.danger : undefined}
          />
        </IconSlot>
      )}
    </Paper>
  );
}
