import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SearchResultsHeaderBar } from "@components/Channel/MessageSearchResultRow";
import { PostComments } from "@components/Post/PostComments";
import { FEED_COMMENTS_WIDTH } from "@components/Post/feedLayout";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ChatCircleIcon, XIcon } from "@phosphor-icons/react";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  post: Post;
  onClose: () => void;
}

export const PostCommentsPanel = observer(({ post, onClose }: Props) => {
  const { t } = useTranslation("chat");

  return (
    <Paper
      surfaceRole="chrome"
      elevation={0}
      direction="column"
      flex={`0 0 ${FEED_COMMENTS_WIDTH}px`}
      overflow="hidden"
      minHeight={0}
      borderTop="0 !important"
      borderRight="0 !important"
      borderBottom="0 !important"
    >
      <SearchResultsHeaderBar
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
      >
        <Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
          <ChatCircleIcon weight="bold" size={16} css={{ opacity: 0.45 }} />
          <Typography level="label-sm" weight="bold">
            {t("feed.comments.title")}
            {post.commentCount > 0 ? ` · ${post.commentCount}` : ""}
          </Typography>
        </Stack>
        <IconButton
          variant="plain"
          size="sm"
          onClick={onClose}
          aria-label={t("feed.comments.close")}
        >
          <XIcon />
        </IconButton>
      </SearchResultsHeaderBar>

      <Stack
        flex={1}
        p={2.5}
        css={{ minHeight: 0, minWidth: 0, overflow: "hidden" }}
      >
        <PostComments post={post} variant="panel" autoFocus />
      </Stack>
    </Paper>
  );
});
