import { Paper } from "@components/Paper";
import { ChannelViewSkeleton } from "@components/Skeletons";
import { TextChannelView } from "@components/Views/TextChannelView";
import { ForumChannelView } from "@components/Views/ForumChannelView";
import { VoiceChannelView } from "@components/Views/VoiceChannelView";
import { useAppStore } from "@hooks/useStores";
import { NsfwLockedNotice } from "@renderer/components/NsfwLockedNotice";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  "/_authenticated/spaces/$spaceId/$channelId"
)({
  component: observer(RouteComponent),
  validateSearch: (search) => ({
    ...(search.chat === undefined ? {} : { chat: search.chat })
  })
});

function RouteComponent(): ReactNode {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { spaceId, channelId } = Route.useParams();
  const { chat } = Route.useSearch();
  const navigate = useNavigate();

  const space = app.spaces.get(spaceId);

  const spaceChannel =
    space?.channels.find((candidate) => candidate.id === channelId) ?? null;
  const storedChannel = app.channels.get(channelId);
  const thread =
    storedChannel?.isThread && storedChannel.spaceId === spaceId
      ? storedChannel
      : null;
  const channel = spaceChannel ?? thread;
  const [resolvingThread, setResolvingThread] = useState(
    () => !spaceChannel && !storedChannel
  );
  const activeChannel =
    channel &&
    (channel.canRedirect || channel.isThread) &&
    space?.members.me?.canViewChannel(channel)
      ? channel
      : null;

  useEffect(() => {
    if (!space || spaceChannel || app.channels.has(channelId)) {
      setResolvingThread(false);
      return;
    }
    let canceled = false;
    setResolvingThread(true);
    app.channels
      .resolve(channelId)
      .catch(() => undefined)
      .finally(() => {
        if (!canceled) setResolvingThread(false);
      });
    return () => {
      canceled = true;
    };
  }, [app, space, spaceChannel, channelId]);

  const openChat = Boolean(activeChannel?.isVoiceChannel && chat === true);

  useEffect(() => {
    if (!space || resolvingThread) return;

    if (!activeChannel) {
      navigate({
        to: "/spaces/$spaceId",
        params: { spaceId },
        replace: true
      });
      return;
    }

    app.spaces.setActive(spaceId);
    app.spaces.setMostRecentSpace(spaceId);
    app.channels.setActive(channelId);
    const listChannelId = activeChannel.isThread
      ? (activeChannel.parentId ?? channelId)
      : channelId;
    app.channels.setMostRecentChannelForSpace(spaceId, listChannelId);

    app.gateway.onChannelOpen(spaceId, listChannelId);
  }, [
    app,
    navigate,
    space,
    activeChannel,
    resolvingThread,
    spaceId,
    channelId
  ]);

  if (!activeChannel)
    return <ChannelViewSkeleton label={t("loadingChannel")} />;

  if (activeChannel.isNsfwLocked) return <NsfwLockedNotice kind="channel" />;

  return (
    <>
      {(activeChannel.isTextChannel || activeChannel.isThread) && (
        <TextChannelView channel={activeChannel} />
      )}
      {activeChannel.isForum && <ForumChannelView channel={activeChannel} />}
      {activeChannel.isVoiceChannel && (
        <Paper
          surfaceRole="content"
          elevation={0}
          direction="column"
          flex="1 1 auto"
          minWidth={0}
          overflow="hidden"
          height="100%"
          borderRadius={0}
        >
          <VoiceChannelView channel={activeChannel} showChat={openChat} />
        </Paper>
      )}
    </>
  );
}
