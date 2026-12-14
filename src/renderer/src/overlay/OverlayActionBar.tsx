import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Divider, IconButton, Paper, useTheme } from "@mutualzz/ui-web";
import {
  AppWindowIcon,
  HeadphonesIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon,
  XIcon
} from "@phosphor-icons/react";
import { OverlayTooltip } from "./OverlayTooltip";
import type {
  OverlayAction,
  OverlayLabels,
  OverlayVoiceControls
} from "./types";

export function OverlayActionBar({
  controls,
  inCall,
  labels,
  onAction
}: {
  controls: OverlayVoiceControls;
  inCall: boolean;
  labels: OverlayLabels | null;
  onAction: (action: OverlayAction) => void;
}) {
  const { theme } = useTheme();
  const iconColor = theme.typography.colors.primary;

  return (
    <div
      style={{
        position: "fixed",
        top: theme.spacing(4),
        left: "50%",
        transform: "translateX(-50%)"
      }}
    >
      <Paper
        variant="outlined"
        elevation={3}
        borderRadius={999}
        px={2}
        py={1}
        direction="row"
        alignItems="center"
        spacing={1}
      >
        {inCall && (
          <>
            <OverlayTooltip
              label={controls.muted ? labels?.unmute : labels?.mute}
            >
              <IconButton
                variant={controls.muted ? "soft" : "plain"}
                color={controls.muted ? "danger" : iconColor}
                aria-label={controls.muted ? labels?.unmute : labels?.mute}
                onClick={() => onAction({ type: "toggleMute" })}
              >
                {controls.muted ? (
                  <MicrophoneSlashIcon weight="fill" />
                ) : (
                  <MicrophoneIcon weight="fill" />
                )}
              </IconButton>
            </OverlayTooltip>
            <OverlayTooltip
              label={controls.deafened ? labels?.undeafen : labels?.deafen}
            >
              <IconButton
                variant={controls.deafened ? "soft" : "plain"}
                color={controls.deafened ? "danger" : iconColor}
                aria-label={
                  controls.deafened ? labels?.undeafen : labels?.deafen
                }
                onClick={() => onAction({ type: "toggleDeafen" })}
              >
                {controls.deafened ? (
                  <HeadphonesOffIcon weight="fill" />
                ) : (
                  <HeadphonesIcon weight="fill" />
                )}
              </IconButton>
            </OverlayTooltip>
            <OverlayTooltip label={labels?.disconnect}>
              <IconButton
                variant="solid"
                color="danger"
                aria-label={labels?.disconnect}
                onClick={() => onAction({ type: "disconnect" })}
              >
                <PhoneIcon
                  weight="fill"
                  css={{ transform: "rotate(135deg)" }}
                />
              </IconButton>
            </OverlayTooltip>
            <Divider orientation="vertical" css={{ opacity: 0.5 }} />
          </>
        )}
        <OverlayTooltip label={labels?.openApp}>
          <IconButton
            variant="plain"
            color={iconColor}
            aria-label={labels?.openApp}
            onClick={() => onAction({ type: "openApp" })}
          >
            <AppWindowIcon weight="fill" />
          </IconButton>
        </OverlayTooltip>
        <OverlayTooltip label={labels?.close}>
          <IconButton
            variant="plain"
            color={iconColor}
            aria-label={labels?.close}
            onClick={() => onAction({ type: "close" })}
          >
            <XIcon weight="bold" />
          </IconButton>
        </OverlayTooltip>
      </Paper>
    </div>
  );
}
