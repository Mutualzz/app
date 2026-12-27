import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { CameraMenuButton } from "@components/Call/CameraMenuButton";
import { SoundboardPicker } from "@components/Call/stage/SoundboardPicker";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { IconButton } from "@components/IconButton";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { type Color, formatColor } from "@mutualzz/ui-core";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import {
  GearIcon,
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
import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { useNavigate } from "@tanstack/react-router";
import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";
import { NoiseSuppressionPopover } from "@components/User/NoiseSuppressionPopover";
import { useVoiceControls } from "@hooks/useVoiceControls";

export const UserBar = observer(() => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { openModal } = useModal();
  const { openContextMenu } = useMenu();
  const [hovered, setHovered] = useState(false);
  const { t } = useTranslation("chat");
  const { toggleMute, toggleDeafen } = useVoiceControls();

  const voiceChannel = app.voice.channel;

  const voiceStatus = app.voice.connectionStatus;
  const voiceError = app.voice.connectionError;

  const showVoicePill =
    Boolean(voiceChannel) ||
    voiceStatus === "connecting" ||
    voiceStatus === "failed";

  const account = app.account;
  const selfVoiceState = account ? app.voiceStates.get(account.id) : undefined;
  const selfElapsed = useElapsedClock(
    selfVoiceState?.channelId && !selfVoiceState.disconnectedAt
      ? selfVoiceState.joinedAt
      : null
  );

  let voiceTitle: string;
  let voiceTitleColor: Color;
  switch (voiceStatus) {
    case "connecting":
      voiceTitle = t("voice.connection.rtcConnecting");
      voiceTitleColor = "warning";
      break;
    case "connected":
      voiceTitle = t("voice.connection.voiceConnected");
      voiceTitleColor = "success";
      break;
    case "failed":
      voiceTitle = t("voice.connection.failed");
      voiceTitleColor = "danger";
      break;
    case "idle":
    default:
      voiceTitle = t("voice.title");
      voiceTitleColor = "neutral";
  }

  let voiceSubtitle: string | undefined;
  if (voiceChannel) {
    if (voiceChannel.spaceId) {
      voiceSubtitle =
        `${markdownToPlainText(voiceChannel.name)} / ${voiceChannel.space?.name ?? ""}`.trim();
    } else {
      voiceSubtitle =
        voiceChannel.name ||
        voiceChannel.dmRecipient?.displayName ||
        t("call.inCall");
    }
  } else if (voiceStatus === "failed") {
    voiceSubtitle = voiceError ?? t("voice.connection.unableToConnect");
  }

  const canHangup =
    Boolean(app.voice.currentChannelId) || voiceStatus === "failed";

  const cameraEnabled = app.voice.cameraEnabled;
  const screenShareEnabled = app.voice.screenShareEnabled;

  if (!account) return null;

  return (
    <Stack mb={2} ml={1} width="97.5%" flexShrink={0} direction="column">
      {showVoicePill && (
        <Paper
          borderTopRightRadius={15}
          borderTopLeftRadius={15}
          elevation={app.settings?.preferEmbossed ? 5 : 1}
          color="neutral"
          p={2.5}
          zIndex={theme.zIndex.appBar + 1}
          direction="column"
          spacing={2.5}
        >
          <Stack
            width="100%"
            alignItems="center"
            justifyContent="space-between"
          >
            <Stack
              spacing={1.25}
              direction="column"
              minWidth={0}
              flex={1}
              role={voiceChannel ? "button" : undefined}
              tabIndex={voiceChannel ? 0 : undefined}
              onClick={() => {
                if (!voiceChannel) return;
                if (voiceChannel.spaceId) {
                  navigate({
                    to: "/spaces/$spaceId/$channelId",
                    params: {
                      spaceId: voiceChannel.spaceId,
                      channelId: voiceChannel.id
                    }
                  });
                  return;
                }
                navigate({
                  to: "/@me/$channelId",
                  params: {
                    channelId: voiceChannel.id
                  }
                });
              }}
              onKeyDown={(e) => {
                if (!voiceChannel) return;
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                if (voiceChannel.spaceId) {
                  navigate({
                    to: "/spaces/$spaceId/$channelId",
                    params: {
                      spaceId: voiceChannel.spaceId,
                      channelId: voiceChannel.id
                    }
                  });
                  return;
                }
                navigate({
                  to: "/@me/$channelId",
                  params: {
                    channelId: voiceChannel.id
                  }
                });
              }}
              css={
                voiceChannel
                  ? {
                      cursor: "pointer",
                      borderRadius: 8,
                      "&:hover": {
                        opacity: 0.85
                      }
                    }
                  : undefined
              }
              aria-label={
                voiceSubtitle ? `${voiceTitle}, ${voiceSubtitle}` : voiceTitle
              }
            >
              <Typography
                variant="plain"
                color={voiceTitleColor}
                level="body-sm"
              >
                {voiceTitle}
              </Typography>

              {voiceSubtitle && (
                <Typography
                  level="body-xs"
                  textColor="secondary"
                  fontFamily="monospace"
                  css={{
                    maxWidth: "17rem",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                  title={voiceSubtitle}
                >
                  {voiceChannel?.spaceId ? (
                    <>
                      <ChannelName
                        name={voiceChannel.name}
                        spaceId={voiceChannel.spaceId}
                      />
                      {voiceChannel.space?.name
                        ? ` / ${voiceChannel.space.name}`
                        : ""}
                    </>
                  ) : (
                    voiceSubtitle
                  )}
                </Typography>
              )}
              {selfElapsed && (
                <Typography
                  level="label-xs"
                  textColor="muted"
                  css={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
                  aria-label={t("voice.elapsedInChannel", {
                    time: selfElapsed
                  })}
                >
                  {selfElapsed}
                </Typography>
              )}
            </Stack>

            <Stack direction="row" spacing={0.5} alignItems="center">
              {voiceStatus === "connected" && <NoiseSuppressionPopover />}
              <Tooltip
                content={t("voice.connection.disconnect")}
                placement="top"
              >
                <IconButton
                  disabled={!canHangup}
                  onClick={() => {
                    void app.voice.leave();
                  }}
                >
                  <PhoneIcon
                    weight="fill"
                    css={{
                      transform: "rotate(135deg)"
                    }}
                  />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={1.25} width="100%">
            <Tooltip
              placement="top"
              content={
                cameraEnabled
                  ? t("voice.controls.disableCamera")
                  : t("voice.controls.enableCamera")
              }
            >
              <IconButton
                variant="soft"
                onClick={() => {
                  app.voice.toggleCamera();
                  if (
                    voiceChannel &&
                    app.channels.activeId != voiceChannel?.id &&
                    !cameraEnabled
                  ) {
                    if (voiceChannel.spaceId) {
                      navigate({
                        to: "/spaces/$spaceId/$channelId",
                        params: {
                          spaceId: voiceChannel.spaceId,
                          channelId: voiceChannel.id
                        }
                      });
                    } else {
                      navigate({
                        to: "/@me/$channelId",
                        params: {
                          channelId: voiceChannel.id
                        }
                      });
                    }
                  }
                }}
                css={{
                  flex: 1
                }}
              >
                {cameraEnabled ? (
                  <VideoCameraIcon weight="fill" color={theme.colors.success} />
                ) : (
                  <VideoCameraSlashIcon weight="fill" />
                )}
              </IconButton>
            </Tooltip>
            <CameraMenuButton placement="userBar" variant="soft" />

            <Tooltip
              placement="top"
              content={
                screenShareEnabled
                  ? t("voice.controls.stopSharing")
                  : t("voice.controls.shareScreen")
              }
            >
              <IconButton
                variant="soft"
                onClick={() => app.voice.toggleScreenShare()}
                css={{
                  flex: 1
                }}
                color={screenShareEnabled ? theme.colors.success : undefined}
              >
                <MonitorArrowUpIcon weight="fill" />
              </IconButton>
            </Tooltip>

            <SoundboardPicker
              placement="userBar"
              disabled={app.voice.effectiveSelfDeaf}
            />

            {screenShareEnabled && app.voice.screenShareSupportsAudio && (
              <Tooltip
                placement="top"
                content={
                  app.voice.screenShareAudioEnabled
                    ? t("voice.controls.muteStreamAudio")
                    : t("voice.controls.unmuteStreamAudio")
                }
              >
                <IconButton
                  variant="soft"
                  onClick={() => app.voice.toggleScreenShareAudio()}
                >
                  {app.voice.screenShareAudioEnabled ? (
                    <SpeakerHighIcon
                      weight="fill"
                      color={theme.colors.success}
                    />
                  ) : (
                    <SpeakerSlashIcon weight="fill" />
                  )}
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Paper>
      )}

      <Paper
        justifyContent="space-between"
        alignItems="center"
        px={2.5}
        py={1.25}
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        color="neutral"
        borderTop={showVoicePill ? "0 !important" : undefined}
        width="100%"
        zIndex={theme.zIndex.appBar + 1}
        spacing={1.25}
        {...(showVoicePill
          ? {
              borderBottomRightRadius: 15,
              borderBottomLeftRadius: 15
            }
          : { borderRadius: 15 })}
        minWidth="10rem"
        direction="row"
      >
        <Paper
          direction="row"
          alignItems="center"
          spacing={2.5}
          width={showVoicePill ? "75%" : "100%"}
          px={1}
          py={0.25}
          minWidth={0}
          borderRadius={6}
          variant={hovered ? "soft" : "plain"}
          color={formatColor(theme.colors.neutral, {
            alpha: 90,
            format: "hexa"
          })}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();

            openContextMenu(
              event,
              {
                id: generateMenuIDs.user(account.id),
                type: "account",
                account
              },
              null,
              {
                x: Math.round(rect.left),
                y: Math.round(rect.top - 8)
              }
            );
          }}
          css={{
            cursor: "pointer",
            userSelect: "none",
            transition: "background-color 0.2s"
          }}
        >
          <UserAvatar user={account} size={48} badge />
          <Stack direction="column" minWidth={0} flex={1}>
            <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
              <Typography
                level="body-sm"
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
                minWidth={0}
              >
                {account.displayName}
              </Typography>
            </Stack>
            {hovered && (
              <Typography
                level="body-xs"
                textColor="muted"
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
              >
                {account.username}
              </Typography>
            )}

            {!hovered && account.presence && (
              <SmallActivityStatus
                vertical={false}
                presence={account.presence}
                showStatus
              />
            )}
          </Stack>
        </Paper>

        <Stack
          alignItems="center"
          direction="row"
          spacing={0.25}
          mr={1.25}
          flexShrink={0}
        >
          <Tooltip
            placement="top"
            content={
              app.voice.spaceMute
                ? t("voice.controls.spaceMuted")
                : app.voice.effectiveSelfMute
                  ? t("voice.controls.muted")
                  : t("voice.controls.mute")
            }
          >
            <IconButton variant="plain" onClick={toggleMute}>
              {app.voice.effectiveSelfMute ? (
                <MicrophoneSlashIcon
                  weight="fill"
                  color={app.voice.spaceMute ? theme.colors.danger : undefined}
                />
              ) : (
                <MicrophoneIcon weight="fill" />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip
            placement="top"
            content={
              app.voice.spaceDeaf
                ? t("voice.controls.spaceDeafened")
                : app.voice.effectiveSelfDeaf
                  ? t("voice.controls.deafened")
                  : t("voice.controls.deafen")
            }
          >
            <IconButton variant="plain" onClick={toggleDeafen}>
              {app.voice.effectiveSelfDeaf ? (
                <HeadphonesOffIcon
                  weight="fill"
                  color={app.voice.spaceDeaf ? theme.colors.danger : undefined}
                />
              ) : (
                <HeadphonesIcon weight="fill" />
              )}
            </IconButton>
          </Tooltip>

          <Tooltip placement="top" content={t("voice.controls.settings")}>
            <IconButton
              data-tour="settings"
              onClick={() => openModal("user-settings", <UserSettingsModal />)}
              variant="plain"
            >
              <GearIcon weight="fill" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Paper>
    </Stack>
  );
});
