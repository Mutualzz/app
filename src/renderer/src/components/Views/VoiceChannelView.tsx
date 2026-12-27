import { ChannelName } from "@components/Channel/ChannelName";
import { CallJoinControls } from "@components/Call/stage/CallJoinControls";
import { CallStage } from "@components/Call/stage/CallStage";
import { getCallTiles } from "@components/Call/stage/callTiles";
import { ChannelFileDropZone } from "@components/Channel/ChannelFileDropZone";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { VoiceChannelHeader } from "@components/Channel/VoiceChannelHeader";
import { VoiceMinecraftBadge } from "@components/Channel/VoiceChannelMemberRow";
import { Paper as AppPaper } from "@components/Paper";
import { PanelResizeBar } from "@components/PanelResizeBar";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import {
  MessageInput,
  type MessageInputHandle
} from "@components/Message/MessageInput";
import { MessageList } from "@components/Message/MessageList";
import { SpaceInviteToSpaceModal } from "@components/Space/SpaceInviteToSpaceModal";
import { SpaceEventLiveBar } from "@components/SpaceEvents/SpaceEventLiveBar";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useCallPage } from "@hooks/useCallPage";
import { useAppStore } from "@hooks/useStores";
import { IconSlot, Paper, Stack, Typography } from "@mutualzz/ui-web";
import { ChatCircleIcon, UserPlusIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  channel: Channel;
  showChat?: boolean;
}

export const VoiceChannelView = observer(
  ({ channel, showChat = false }: Props) => {
    const app = useAppStore();
    const navigate = useNavigate();
    const { t } = useTranslation("chat");
    const { openModal } = useModal();
    const messageInputRef = useRef<MessageInputHandle>(null);
    const chatPanelRef = useRef<HTMLDivElement>(null);

    useCallPage(channel.id);

    useEffect(() => {
      app.setVoiceChatVisible(showChat);
    }, [app, showChat]);

    if (!channel.spaceId) return null;

    const spaceId = channel.spaceId;
    const embossed = app.settings?.preferEmbossed;
    const selfState = app.account
      ? app.voiceStates.getByChannel(app.account.id, channel.id)
      : undefined;
    const selfOnMinecraft = selfState?.client === "minecraft";
    const isEmpty = getCallTiles(app, channel).length === 0;

    const join = () => void app.voice.join({ spaceId, channelId: channel.id });

    const openChat = () =>
      void navigate({
        to: "/spaces/$spaceId/$channelId",
        search: { chat: true },
        params: { spaceId, channelId: channel.id }
      });

    const openInvite = () =>
      openModal(
        "invite-to-space",
        <SpaceInviteToSpaceModal channel={channel} />
      );

    return (
      <Stack flex={1} minWidth={0} minHeight={0}>
        <Stack direction="column" flex={1} minWidth={0} minHeight={0}>
          <AppPaper
            elevation={embossed ? 5 : 0}
            px={2.5}
            height="2.95rem"
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            flexShrink={0}
            borderLeft="0 !important"
            borderRight="0 !important"
            borderTop="0 !important"
            boxShadow="0 !important"
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
              minWidth={0}
            >
              <IconSlot size={16}>
                <ChannelEntityIcon channel={channel} />
              </IconSlot>
              <Typography
                level="label-sm"
                weight="bold"
                minWidth={0}
                overflow="hidden"
                textOverflow="ellipsis"
                whiteSpace="nowrap"
              >
                <ChannelName name={channel.name} spaceId={channel.spaceId} />
              </Typography>
            </Stack>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Tooltip content={t("voice.invite")} placement="bottom">
                <IconButton aria-label={t("voice.invite")} onClick={openInvite}>
                  <UserPlusIcon weight="fill" />
                </IconButton>
              </Tooltip>
              {!showChat && (
                <Tooltip content={t("voice.openChat")} placement="bottom">
                  <IconButton
                    aria-label={t("voice.openChat")}
                    onClick={openChat}
                  >
                    <ChatCircleIcon weight="fill" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          </AppPaper>
          <SpaceEventLiveBar channel={channel} />
          {selfOnMinecraft && (
            <Paper
              px={2}
              py={1}
              mx={2}
              mt={2}
              borderRadius={8}
              variant="soft"
              color="neutral"
              direction="row"
              alignItems="center"
              spacing={1}
            >
              <VoiceMinecraftBadge />
              <Typography level="label-sm" textColor="muted">
                {t("voice.controls.audioInMinecraft")}
              </Typography>
            </Paper>
          )}
          {isEmpty ? (
            <Stack
              flex={1}
              direction="column"
              alignItems="center"
              justifyContent="center"
              spacing={2.5}
            >
              <Typography fontWeight="bold" level="h2">
                <ChannelName name={channel.name} spaceId={channel.spaceId} />
              </Typography>
              <Typography level="h6">{t("voice.noOneInVoice")}</Typography>
              <Button padding={12} color="neutral" onClick={join}>
                {t("voice.joinVoice")}
              </Button>
            </Stack>
          ) : (
            <CallStage
              key={channel.id}
              channel={channel}
              outsideControls={
                selfOnMinecraft ? undefined : (
                  <CallJoinControls channel={channel} />
                )
              }
            />
          )}
        </Stack>

        {showChat && (
          <>
            <Paper
              ref={chatPanelRef}
              elevation={embossed ? 3 : 0}
              direction="column"
              borderTop="0 !important"
              borderRight="0 !important"
              borderBottom="0 !important"
              width={app.voiceChatWidth}
              position="relative"
              css={{
                flexShrink: 0,
                minWidth: 0,
                maxWidth: "50%"
              }}
            >
              <PanelResizeBar
                edge="left"
                width={app.voiceChatWidth}
                onResize={(width) => app.setVoiceChatWidth(width)}
                onReset={() => app.resetVoiceChatWidth()}
                measureParent
              />
              <VoiceChannelHeader channel={channel} />
              <ChannelFileDropZone
                channel={channel}
                onDropFiles={(files) =>
                  messageInputRef.current?.addFiles(files)
                }
              >
                <MessageList channel={channel} />
                <MessageInput
                  key={channel.id}
                  ref={messageInputRef}
                  channel={channel}
                />
              </ChannelFileDropZone>
            </Paper>
          </>
        )}
      </Stack>
    );
  }
);
