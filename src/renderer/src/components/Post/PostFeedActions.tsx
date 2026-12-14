import { SharePostModal } from "@components/Post/SharePostModal";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  ChatCircleIcon,
  HeartIcon,
  RepeatIcon
} from "@phosphor-icons/react";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const ActionPill = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: theme.spacing(1.5),
    height: 28,
    padding: `0 ${theme.spacing(2)}`,
    borderRadius: 8,
    color: active ? theme.colors.primary : "inherit",
    border: `1px solid ${
      active
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: active
      ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
      : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",

    "&:hover": {
      background: active
        ? formatColor(theme.colors.primary, { alpha: 28, format: "hexa" })
        : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" })
    }
  })
);

const Action = ({
  label,
  icon,
  count,
  active,
  onClick
}: {
  label: string;
  icon: ReactNode;
  count?: number;
  active?: boolean;
  onClick?: () => void;
}) => (
  <Tooltip content={label}>
    <ActionPill
      type="button"
      active={active}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
      {count != null && (
        <Typography level="body-sm" lineHeight={1} textColor="inherit">
          {count}
        </Typography>
      )}
    </ActionPill>
  </Tooltip>
);

export const PostFeedActions = observer(
  ({
    post,
    commentsActive,
    onOpenComments
  }: {
    post: Post;
    commentsActive?: boolean;
    onOpenComments?: () => void;
  }) => {
    const { openModal } = useModal();
    const { t } = useTranslation("chat");

    return (
      <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap">
        <Action
          label={post.liked ? t("feed.actions.unlike") : t("feed.actions.like")}
          icon={
            <HeartIcon size={16} weight={post.liked ? "fill" : "regular"} />
          }
          count={post.likeCount}
          active={post.liked}
          onClick={() => {
            post.toggleLike().catch(() => {
              return;
            });
          }}
        />
        <Action
          label={t("feed.comments.title")}
          icon={
            <ChatCircleIcon
              size={16}
              weight={commentsActive ? "fill" : "regular"}
            />
          }
          count={post.commentCount}
          active={commentsActive}
          onClick={onOpenComments}
        />
        <Action
          label={t("feed.share.title")}
          icon={
            <RepeatIcon size={16} weight={post.shared ? "fill" : "regular"} />
          }
          count={post.shareCount}
          active={post.shared}
          onClick={() =>
            openModal(`share-post-${post.id}`, <SharePostModal post={post} />)
          }
        />
        <Action
          label={
            post.saved
              ? t("feed.actions.unsavePost")
              : t("feed.actions.savePost")
          }
          icon={
            <BookmarkSimpleIcon
              size={16}
              weight={post.saved ? "fill" : "regular"}
            />
          }
          active={post.saved}
          onClick={() => {
            post.toggleSave().catch(() => {
              return;
            });
          }}
        />
      </Stack>
    );
  }
);
