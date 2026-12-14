import { FileDropZone } from "@components/FileDropZone";
import { FeedCommentsLayout } from "@components/Post/FeedCommentsLayout";
import { FEED_COLUMN_MAX_WIDTH } from "@components/Post/feedLayout";
import { PostCard } from "@components/Post/PostCard";
import { MediaPostCard } from "@components/Post/MediaPostCard";
import { PostListSkeleton } from "@components/Skeletons";
import {
  PostComposer,
  type PostComposerHandle
} from "@components/Post/PostComposer";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  ScribbleIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Virtuoso } from "react-virtuoso";

interface Props {
  variant: "friends" | "for-you" | "saved";
  showComposer?: boolean;
}

const LIMIT = 25;

interface PostListContext {
  isLoading: boolean;
  isFetchingMore: boolean;
  loadingLabel: string;
  emptyIcon: ReactNode;
  emptyLabel: string;
}

const PostListEmpty = ({ context }: { context: PostListContext }) => {
  if (context.isLoading) return null;

  return (
    <Stack
      direction="column"
      spacing={0.5}
      alignItems="center"
      justifyContent="center"
      textAlign="center"
      py={4}
      width="100%"
    >
      {context.emptyIcon}
      <Typography level="body-sm" textColor="secondary">
        {context.emptyLabel}
      </Typography>
    </Stack>
  );
};

const PostListFooter = ({ context }: { context: PostListContext }) => {
  if (context.isLoading || context.isFetchingMore)
    return (
      <div
        css={(theme) => ({
          width: "100%",
          maxWidth: FEED_COLUMN_MAX_WIDTH,
          margin: "0 auto",
          paddingBottom: theme.spacing(3)
        })}
      >
        <PostListSkeleton
          label={context.loadingLabel}
          count={context.isLoading ? 3 : 1}
        />
      </div>
    );

  return null;
};

export const PostList = observer(({ variant, showComposer }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const composerRef = useRef<PostComposerHandle>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch
  } = useInfiniteQuery({
    queryKey: ["posts", variant],
    initialPageParam: variant === "for-you" ? 1 : undefined,
    queryFn: async ({ pageParam }: any) => {
      if (variant === "for-you") {
        const posts = await app.posts.getForYouFeed({
          page: pageParam ?? 1,
          limit: LIMIT
        });

        return {
          ids: posts.map((post) => post.id),
          nextPage: (pageParam ?? 1) + 1,
          count: posts.length
        };
      }

      const posts =
        variant === "saved"
          ? await app.posts.getSavedFeed({ before: pageParam, limit: LIMIT })
          : await app.posts.getFriendsFeed({
              before: pageParam,
              limit: LIMIT
            });

      return {
        ids: posts.map((post) => post.id),
        nextCursor: posts[posts.length - 1]?.id,
        count: posts.length
      };
    },
    getNextPageParam: (lastPage: any) => {
      if (!lastPage.count || lastPage.count < LIMIT) return undefined;
      return variant === "for-you" ? lastPage.nextPage : lastPage.nextCursor;
    }
  });

  const ids = data?.pages.flatMap((page: any) => page.ids as string[]) ?? [];

  const posts = ids
    .map((id) => app.posts.get(id))
    .filter((post): post is NonNullable<typeof post> => !!post);

  const handleEndReached = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    fetchNextPage().catch(() => {
      return;
    });
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handlePosted = useCallback(() => {
    void refetch();
  }, [refetch]);

  const emptyIconProps = { size: 28, color: theme.typography.colors.muted };
  const emptyIcon =
    variant === "saved" ? (
      <BookmarkSimpleIcon {...emptyIconProps} />
    ) : variant === "friends" ? (
      <UsersIcon {...emptyIconProps} />
    ) : (
      <ScribbleIcon {...emptyIconProps} />
    );

  const listBody = (
    <Virtuoso
      id="post-list-scroll"
      style={{ flex: 1, width: "100%", height: "100%", minHeight: 0 }}
      data={posts}
      computeItemKey={(_, post) => post.id}
      endReached={handleEndReached}
      increaseViewportBy={{ top: 600, bottom: 1200 }}
      context={{
        isLoading,
        isFetchingMore: isFetchingNextPage,
        loadingLabel: t("loading"),
        emptyIcon,
        emptyLabel:
          variant === "saved" ? t("feed.empty.saved") : t("feed.empty.posts")
      }}
      components={{ Footer: PostListFooter, EmptyPlaceholder: PostListEmpty }}
      itemContent={(_, post) => (
        <div
          css={(theme) => ({
            width: "100%",
            maxWidth: FEED_COLUMN_MAX_WIDTH,
            margin: "0 auto",
            paddingBottom: theme.spacing(3)
          })}
        >
          {post.attachments.length > 0 ? (
            <MediaPostCard post={post} />
          ) : (
            <PostCard post={post} />
          )}
        </div>
      )}
    />
  );

  if (showComposer) {
    return (
      <FeedCommentsLayout>
        <FileDropZone
          enabled
          onDropFiles={(files) => composerRef.current?.addFiles(files)}
          width="100%"
          height="100%"
          css={{ minHeight: 0, display: "flex", flexDirection: "column" }}
        >
          <div
            css={{
              width: "100%",
              maxWidth: FEED_COLUMN_MAX_WIDTH,
              margin: "0 auto",
              flexShrink: 0,
              paddingBottom: theme.spacing(2.5)
            }}
          >
            <PostComposer ref={composerRef} onPosted={handlePosted} />
          </div>
          {listBody}
        </FileDropZone>
      </FeedCommentsLayout>
    );
  }

  return <FeedCommentsLayout>{listBody}</FeedCommentsLayout>;
});
