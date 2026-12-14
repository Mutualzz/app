import { NsfwMediaBlur } from "@components/Message/NsfwMediaBlur";
import { Paper } from "@components/Paper";
import { MessageAttachment } from "@components/Message/MessageAttachment";
import { MessageEmbed } from "@components/Message/MessageEmbed";
import { MessageSticker } from "@components/Message/MessageSticker";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useFeedComments } from "@components/Post/FeedCommentsLayout";
import { PostFeedActions } from "@components/Post/PostFeedActions";
import { PostFeedHeader } from "@components/Post/PostFeedHeader";
import { PostHashtags } from "@components/Post/PostHashtags";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { useMenu } from "@contexts/ContextMenu.context";
import { postToolbarHoverCss } from "@components/Post/PostToolbar";
import { useRef } from "react";

const GIF_URL_PATTERN =
  /^https?:\/\/(klipy\.com\/gifs\/|tenor\.com\/|c\.tenor\.com\/|media\.tenor\.com\/|giphy\.com\/|media\.giphy\.com\/|i\.giphy\.com\/|imgur\.com\/|i\.imgur\.com\/|redgifs\.com\/|.*\.gif(\?\S*)?$)\S*$/i;

interface Props {
  post: Post;
}

export const PostCard = observer(({ post }: Props) => {
  const app = useAppStore();
  const { commentsPostId, openComments } = useFeedComments();
  const containerRef = useRef<HTMLDivElement>(null);
  const { openContextMenu } = useMenu();

  const stickerExpressions = post.expressions.filter(
    (expression) => expression.type === ExpressionType.Sticker
  );

  const hasGifEmbed = post.embeds.some((embed) => embed.type === "gifv");
  const isOnlyGifUrl =
    hasGifEmbed &&
    !!post.content &&
    GIF_URL_PATTERN.test(post.content.trim()) &&
    !post.content.trim().includes(" ");

  return (
    <Paper
      ref={containerRef}
      direction="column"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      surfaceRole="card"
      width="100%"
      overflow="hidden"
      borderRadius={12}
      css={postToolbarHoverCss}
      onContextMenu={(event) => {
        event.preventDefault();
        openContextMenu(event, { type: "post", post });
      }}
    >
      <Stack direction="column" spacing={2.5} p={3} width="100%">
        <PostFeedHeader post={post} />

        {post.content && !isOnlyGifUrl && (
          <MarkdownRenderer role="profile" value={post.content} />
        )}

        {stickerExpressions.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {stickerExpressions.map((sticker) => (
              <MessageSticker key={sticker.id} sticker={sticker} size={64} />
            ))}
          </Stack>
        )}

        {post.embeds.length > 0 && (
          <Stack spacing={1}>
            {post.embeds.map((embed, index) => (
              <MessageEmbed key={index} embed={embed} />
            ))}
          </Stack>
        )}

        {post.attachments.length > 0 && (
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            {post.attachments.map((attachment) => (
              <NsfwMediaBlur key={attachment.id} active={post.nsfw}>
                <MessageAttachment attachment={attachment} />
              </NsfwMediaBlur>
            ))}
          </Stack>
        )}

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
