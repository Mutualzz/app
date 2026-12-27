import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { Paper } from "@components/Paper";
import { MessageSticker } from "@components/Message/MessageSticker";
import { NsfwMediaBlur } from "@components/Message/NsfwMediaBlur";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useFeedComments } from "@components/Post/FeedCommentsLayout";
import { FEED_MEDIA_ASPECT_RATIO } from "@components/Post/feedLayout";
import { PostFeedActions } from "@components/Post/PostFeedActions";
import { PostFeedHeader } from "@components/Post/PostFeedHeader";
import { PostHashtags } from "@components/Post/PostHashtags";
import { useAppStore } from "@hooks/useStores";
import { Popover, Slider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { type APIAttachment, ExpressionType } from "@mutualzz/types";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { useMenu } from "@contexts/ContextMenu.context";
import { postToolbarHoverCss } from "@components/Post/PostToolbar";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  PlayIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon
} from "@phosphor-icons/react";

interface Props {
  post: Post;
}

const DEFAULT_VOLUME = 0;

const MediaSlide = ({
  attachment,
  volume,
  nsfw
}: {
  attachment: APIAttachment;
  volume: number;
  nsfw: boolean;
}) => {
  const isVideo = attachment.contentType.startsWith("video/");
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null
  );
  const [isVisible, setIsVisible] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    if (!isVideo || !videoElement) return;
    videoElement.volume = volume;
  }, [isVideo, videoElement, volume]);

  useEffect(() => {
    if (!isVideo || !videoElement) return;

    let wasVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        if (visible && !wasVisible) setUserPaused(false);
        wasVisible = visible;
        setIsVisible(visible);
      },
      { threshold: 0.5 }
    );

    observer.observe(videoElement);
    return () => observer.disconnect();
  }, [isVideo, videoElement]);

  useEffect(() => {
    if (!isVideo || !videoElement) return;

    if (isVisible && !userPaused) {
      videoElement.play().catch(() => {
        return;
      });
    } else {
      videoElement.pause();
    }
  }, [isVideo, videoElement, isVisible, userPaused]);

  const togglePause = () => {
    if (!isVisible) return;
    setUserPaused((paused) => !paused);
  };

  return (
    <div
      style={{
        flex: "0 0 100%",
        scrollSnapAlign: "start",
        position: "relative",
        width: "100%",
        height: "100%"
      }}
    >
      <NsfwMediaBlur active={nsfw} fill borderRadius={0}>
        {isVideo ? (
          <>
            <video
              ref={setVideoElement}
              src={attachment.url}
              muted={volume === 0}
              loop
              playsInline
              onClick={togglePause}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                cursor: "pointer",
                display: "block"
              }}
            />
            {isVisible && userPaused && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(0,0,0,0.25)",
                  pointerEvents: "none"
                }}
              >
                <PlayIcon size={56} color="#fff" weight="fill" />
              </div>
            )}
          </>
        ) : (
          <img
            src={attachment.url}
            alt={attachment.filename}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block"
            }}
          />
        )}
      </NsfwMediaBlur>
    </div>
  );
};

export const MediaPostCard = observer(({ post }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { commentsPostId, openComments } = useFeedComments();
  const containerRef = useRef<HTMLDivElement>(null);
  const { openContextMenu } = useMenu();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);

  const media = post.attachments;
  const hasVideo = media.some((a) => a.contentType.startsWith("video/"));
  const stickerExpressions = post.expressions.filter(
    (expression) => expression.type === ExpressionType.Sticker
  );

  const onScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    setActiveIndex(Math.round(scroller.scrollLeft / scroller.clientWidth));
  };

  const scrollToIndex = (index: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({
      left: index * scroller.clientWidth,
      behavior: "smooth"
    });
  };

  return (
    <Paper
      ref={containerRef}
      direction="column"
      width="100%"
      overflow="hidden"
      borderRadius={12}
      surfaceRole="card"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      css={postToolbarHoverCss}
      onContextMenu={(event) => {
        event.preventDefault();
        openContextMenu(event, { type: "post", post });
      }}
    >
      <Stack direction="column" spacing={2.5} p={3} width="100%">
        <PostFeedHeader post={post} />

        {post.content && (
          <MarkdownRenderer role="profile" value={post.content} />
        )}

        {stickerExpressions.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {stickerExpressions.map((sticker) => (
              <MessageSticker key={sticker.id} sticker={sticker} size={64} />
            ))}
          </Stack>
        )}

        <Stack
          direction="column"
          width="100%"
          borderRadius={10}
          overflow="hidden"
          css={{
            position: "relative",
            aspectRatio: FEED_MEDIA_ASPECT_RATIO,
            backgroundColor: theme.colors.background
          }}
        >
          <Stack
            ref={scrollerRef}
            onScroll={onScroll}
            direction="row"
            width="100%"
            height="100%"
            css={{
              overflowX: "auto",
              scrollSnapType: "x mandatory",
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              "&::-webkit-scrollbar": {
                display: "none"
              }
            }}
          >
            {media.map((attachment) => (
              <MediaSlide
                key={attachment.id}
                attachment={attachment}
                volume={volume}
                nsfw={post.nsfw}
              />
            ))}
          </Stack>

          {media.length > 1 && (
            <Stack
              direction="row"
              spacing={1}
              position="absolute"
              bottom={10}
              left="50%"
              p={0.75}
              borderRadius={999}
              css={{
                transform: "translateX(-50%)",
                backgroundColor: `${theme.colors.surface}cc`
              }}
            >
              {media.map((attachment, index) => (
                <button
                  key={attachment.id}
                  onClick={() => scrollToIndex(index)}
                  aria-label={t("feed.media.goToMediaA11y", {
                    index: index + 1
                  })}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    background:
                      index === activeIndex
                        ? theme.colors.primary
                        : theme.typography.colors.muted
                  }}
                />
              ))}
            </Stack>
          )}

          {hasVideo && (
            <Popover
              placement="bottom"
              closeOnClickOutside
              p={1}
              triggerCss={{
                position: "absolute",
                top: 10,
                right: 10,
                zIndex: 2
              }}
              trigger={
                <Tooltip content={t("feed.media.volume")}>
                  <IconButton
                    size="sm"
                    variant="soft"
                    aria-label={t("feed.media.volume")}
                  >
                    {volume === 0 ? <SpeakerSlashIcon /> : <SpeakerHighIcon />}
                  </IconButton>
                </Tooltip>
              }
            >
              <Stack direction="column" alignItems="center" spacing={0.5} p={1}>
                <div style={{ height: 80 }}>
                  <Slider
                    orientation="vertical"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(_, value) => setVolume(value as number)}
                    size="sm"
                  />
                </div>
                <Typography level="body-xs">
                  {Math.round(volume * 100)}%
                </Typography>
              </Stack>
            </Popover>
          )}
        </Stack>

        <PostHashtags post={post} />

        <PostFeedActions
          post={post}
          commentsActive={commentsPostId === post.id}
          onOpenComments={() => openComments(post.id, containerRef.current)}
        />
      </Stack>
    </Paper>
  );
});
