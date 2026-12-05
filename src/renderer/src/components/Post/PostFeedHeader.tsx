import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { PostToolbar } from "@components/Post/PostToolbar";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Post } from "@stores/objects/Post";
import { calendarStrings } from "@mutualzz/client";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const PostFeedHeader = observer(({ post }: { post: Post }) => {
  const { t } = useTranslation("chat");

  return (
    <Stack
      direction="row"
      spacing={2}
      alignItems="center"
      justifyContent="space-between"
    >
      <Stack direction="row" spacing={2} alignItems="center" minWidth={0}>
        <UserAvatar user={post.author} size="md" badge />
        <Stack direction="column" spacing={0} minWidth={0}>
          <Typography
            fontWeight={600}
            css={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {post.author?.displayName ?? t("unknownUser")}
          </Typography>
          <Tooltip
            content={dayjs(post.createdAt).format("dddd, MMMM D, YYYY h:mm A")}
          >
            <Typography level="body-sm" textColor="secondary">
              {dayjs(post.createdAt).calendar(undefined, calendarStrings)}
            </Typography>
          </Tooltip>
        </Stack>
      </Stack>

      <PostToolbar post={post} />
    </Stack>
  );
});
