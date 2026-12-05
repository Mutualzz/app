import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";

export const PostHashtags = observer(({ post }: { post: Post }) => {
  if (post.hashtags.length === 0) return null;

  return (
    <Stack direction="row" spacing={1} flexWrap="wrap">
      {post.hashtags.map((hashtag) => (
        <LinkPill
          key={hashtag.id}
          content={
            <Typography level="body-sm" lineHeight={1.6}>
              #{hashtag.tag}
            </Typography>
          }
        />
      ))}
    </Stack>
  );
});
