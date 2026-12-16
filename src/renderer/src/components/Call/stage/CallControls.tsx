import { CameraMenuButton } from "@components/Call/CameraMenuButton";
import { IconButton } from "@components/IconButton";
import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Paper } from "@components/Paper";
import { SoundboardPicker } from "./SoundboardPicker";
import { Tooltip } from "@components/Tooltip";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useAppStore } from "@hooks/useStores";
import { useVoiceControls } from "@hooks/useVoiceControls";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  HeadphonesIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  MonitorArrowUpIcon,
  PhoneIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface ControlButtonProps {
  label: string;
  color?: "danger" | "success";
  solid?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

const ControlButton = ({
  label,
  color,
  solid,
  disabled,
  onClick,
  children
}: ControlButtonProps) => (
  <Tooltip content={label} placement="top">
    <IconButton
      size="lg"
      variant={solid ? "solid" : color ? "soft" : "plain"}
      color={color}
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </IconButton>
  </Tooltip>
);

export const CallControls = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { toggleMute, toggleDeafen, disconnect } = useVoiceControls();

  const { voice } = app;
  const connected = voice.connectionStatus === "connected";
  const muted = voice.effectiveSelfMute;
  const deafened = voice.effectiveSelfDeaf;
  const cameraOn = voice.cameraEnabled;
  const sharing = voice.screenShareEnabled;
  const streamAudioOn = voice.screenShareAudioEnabled;

  const selfState = app.account
    ? app.voiceStates.get(app.account.id)
    : undefined;
  const elapsed = useElapsedClock(connected ? selfState?.joinedAt : null);

  const getMuteLabel = () => {
    if (voice.spaceMute) return t("voice.controls.spaceMuted");
    return muted ? t("voice.controls.unmute") : t("voice.controls.mute");
  };

  const getDeafenLabel = () => {
    if (voice.spaceDeaf) return t("voice.controls.spaceDeafened");
    return deafened ? t("voice.controls.undeafen") : t("voice.controls.deafen");
  };

  return (
    <Paper
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      direction="row"
      alignItems="center"
      spacing={1}
      px={1.5}
      py={1}
      borderRadius={12}
    >
      <Typography
        level="label-sm"
        textColor="secondary"
        textAlign="center"
        css={{ minWidth: 48, fontVariantNumeric: "tabular-nums" }}
      >
        {elapsed ?? "0:00"}
      </Typography>
      <ControlButton
        label={getMuteLabel()}
        color={muted ? "danger" : undefined}
        onClick={toggleMute}
      >
        {muted ? (
          <MicrophoneSlashIcon weight="fill" />
        ) : (
          <MicrophoneIcon weight="fill" />
        )}
      </ControlButton>
      <ControlButton
        label={getDeafenLabel()}
        color={deafened ? "danger" : undefined}
        onClick={toggleDeafen}
      >
        {deafened ? (
          <HeadphonesOffIcon weight="fill" />
        ) : (
          <HeadphonesIcon weight="fill" />
        )}
      </ControlButton>
      <Stack direction="row" alignItems="center">
        <ControlButton
          label={
            cameraOn
              ? t("voice.controls.disableCamera")
              : t("voice.controls.enableCamera")
          }
          color={cameraOn ? "success" : undefined}
          onClick={() => voice.toggleCamera()}
        >
          {cameraOn ? (
            <VideoCameraIcon weight="fill" />
          ) : (
            <VideoCameraSlashIcon weight="fill" />
          )}
        </ControlButton>
        <CameraMenuButton placement="call" />
      </Stack>
      <ControlButton
        label={
          sharing
            ? t("voice.controls.stopSharing")
            : t("voice.controls.shareScreen")
        }
        color={sharing ? "success" : undefined}
        disabled={!connected}
        onClick={() => voice.toggleScreenShare()}
      >
        <MonitorArrowUpIcon weight="fill" />
      </ControlButton>
      {sharing && voice.screenShareSupportsAudio && (
        <ControlButton
          label={
            streamAudioOn
              ? t("voice.controls.muteStreamAudio")
              : t("voice.controls.unmuteStreamAudio")
          }
          color={streamAudioOn ? "success" : undefined}
          onClick={() => voice.toggleScreenShareAudio()}
        >
          {streamAudioOn ? (
            <SpeakerHighIcon weight="fill" />
          ) : (
            <SpeakerSlashIcon weight="fill" />
          )}
        </ControlButton>
      )}
      <SoundboardPicker disabled={!connected || deafened} />
      <ControlButton
        label={t("voice.connection.disconnect")}
        color="danger"
        solid
        onClick={disconnect}
      >
        <PhoneIcon weight="fill" css={{ transform: "rotate(135deg)" }} />
      </ControlButton>
    </Paper>
  );
});
