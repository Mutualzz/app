import { useLatestRef } from "@hooks/useLatestRef";
import { TextChannelHeader } from "@components/Channel/TextChannelHeader";
import { ForumPostCard } from "@components/Forum/ForumPostCard";
import { ForumPostComposer } from "@components/Forum/ForumPostComposer";
import { ForumTagPill } from "@components/Forum/ForumTags";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { MemberList } from "@components/MemberList/MemberList";
import { Paper } from "@components/Paper";
import { ThreadPanel } from "@components/Thread/ThreadPanel";
import { useForum } from "@hooks/useForum";
import { useAppStore } from "@hooks/useStores";
import { ForumLayout, ForumSortOrder } from "@mutualzz/types";
import {
  Box,
  Button,
  CircularProgress,
  Input,
  Popover,
  Radio,
  RadioGroup,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  CaretDownIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SortAscendingIcon
} from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { sortedForumTags } from "@utils/forums";
import { errorMessage } from "@utils/threads";
import { observer } from "mobx-react-lite";
import {
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const GALLERY_CARD_MIN_WIDTH = 240;

interface Props {
  channel: Channel;
}

export const ForumChannelView = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const space = channel.space;
  const me = space?.members.me;
  const canPost = !!me?.canSendMessages(channel);
  const { data: forum } = useForum(channel.id);
  const tags = sortedForumTags(forum?.tags);

  const [search, setSearch] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<ForumSortOrder | null>(null);
  const [layout, setLayout] = useState<ForumLayout | null>(null);
  const [archivedHasMore, setArchivedHasMore] = useState(true);
  const [archivedCursor, setArchivedCursor] = useState<Date | null>(null);
  const archivedQueryRef = useRef(0);
  const [loadingArchived, setLoadingArchived] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [composer, setComposer] = useState<{ title?: string } | null>(null);

  const effectiveSort =
    sortOrder ?? forum?.defaultSortOrder ?? ForumSortOrder.LatestActivity;
  const effectiveLayout = layout ?? forum?.defaultLayout ?? ForumLayout.List;

  useEffect(() => {
    setSearch("");
    setSelectedTagIds([]);
    setSortOrder(null);
    setLayout(null);
    setComposer(null);
  }, [channel.id]);

  const selectedTagKey = selectedTagIds.join(",");
  useEffect(() => {
    archivedQueryRef.current += 1;
    setArchivedCursor(null);
    setArchivedHasMore(true);
    setLoadingArchived(false);
  }, [channel.id, selectedTagKey]);

  useEffect(() => {
    const openId = app.openThreadId;
    if (!openId) return;
    const thread = app.channels.get(openId);
    if (thread && thread.parentId !== channel.id) app.setOpenThreadId(null);
  }, [app, channel.id]);

  const { isLoading } = useQuery({
    queryKey: ["forum-posts", channel.id],
    queryFn: () => app.channels.fetchThreads(channel.id, false),
    staleTime: 60_000
  });

  const posts = app.channels
    .threadsForParent(channel.id)
    .filter((post) => !me || me.canViewChannel(post));

  const visiblePosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts
      .filter(
        (post) =>
          selectedTagIds.length === 0 ||
          (post.thread?.appliedTagIds ?? []).some((tagId) =>
            selectedTagIds.includes(tagId)
          )
      )
      .filter(
        (post) => !query || (post.name ?? "").toLowerCase().includes(query)
      )
      .sort((first, second) => {
        if (first.isPinnedPost !== second.isPinnedPost)
          return first.isPinnedPost ? -1 : 1;
        if (first.threadArchived !== second.threadArchived)
          return first.threadArchived ? 1 : -1;
        if (first.threadArchived && second.threadArchived)
          return (
            (second.thread?.archivedAt?.getTime() ?? 0) -
            (first.thread?.archivedAt?.getTime() ?? 0)
          );
        if (effectiveSort === ForumSortOrder.CreationDate)
          return second.createdAt.getTime() - first.createdAt.getTime();
        return (
          (second.thread?.lastActivityAt.getTime() ?? 0) -
          (first.thread?.lastActivityAt.getTime() ?? 0)
        );
      });
  }, [posts, search, selectedTagIds, effectiveSort]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const canLoadArchived = !isLoading && archivedHasMore && !loadingArchived;

  const loadArchived = async () => {
    const query = archivedQueryRef.current;
    setLoadingArchived(true);
    try {
      const result = await app.channels.fetchThreads(
        channel.id,
        true,
        archivedCursor,
        selectedTagIds
      );
      if (query !== archivedQueryRef.current) return;
      const oldest = result.threads
        .map((thread) => thread.thread?.archivedAt?.getTime())
        .filter((time): time is number => time !== undefined)
        .sort((first, second) => first - second)[0];
      if (oldest !== undefined) setArchivedCursor(new Date(oldest));
      setArchivedHasMore(result.hasMore && oldest !== undefined);
    } catch (error) {
      if (query === archivedQueryRef.current)
        toast.error(errorMessage(error, t("forum.loadFailed")));
    } finally {
      if (query === archivedQueryRef.current) setLoadingArchived(false);
    }
  };

  const loadArchivedRef = useLatestRef(() => void loadArchived());

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !root || !canLoadArchived) return;
    const intersection = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting))
          loadArchivedRef.current();
      },
      { root, rootMargin: "400px" }
    );
    intersection.observe(sentinel);
    return () => intersection.disconnect();
  }, [canLoadArchived, channel.id, selectedTagKey, loadArchivedRef]);

  const openThread = app.openThreadId
    ? app.channels.get(app.openThreadId)
    : undefined;
  const threadForChannel =
    openThread?.isThread &&
    openThread.parentId === channel.id &&
    (!me || me.canViewChannel(openThread))
      ? openThread
      : null;

  const openCreatePost = (initialTitle?: string) => {
    setComposer({ title: initialTitle });
    setSearch("");
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || !canPost) return;
    const title = search.trim();
    if (!title) return;
    event.preventDefault();
    openCreatePost(title);
  };

  const toggleTag = (tagId: string) =>
    setSelectedTagIds((previous) =>
      previous.includes(tagId)
        ? previous.filter((selectedId) => selectedId !== tagId)
        : [...previous, tagId]
    );

  const cardLayout =
    effectiveLayout === ForumLayout.Gallery ? "gallery" : "list";

  return (
    <Stack
      direction="column"
      flex="1 1 auto"
      overflow="hidden"
      height="100%"
      minWidth={0}
    >
      <TextChannelHeader
        channel={channel}
        searchExpanded={false}
        searchDraft=""
        searchSubmitted={false}
        onSearchExpand={() => undefined}
        onSearchDraftChange={() => undefined}
        onSearchSubmit={() => undefined}
        onSearchClose={() => undefined}
      />
      <Stack direction="row" flex="1 1 auto" overflow="hidden" minHeight={0}>
        <Paper
          ref={scrollRef}
          surfaceRole={hasWallpaper ? "content" : undefined}
          elevation={0}
          direction="column"
          flex="1 1 auto"
          overflow="auto"
          minHeight={0}
          minWidth={0}
          borderLeft="0 !important"
          borderRight="0 !important"
          borderBottom="0 !important"
          borderRadius={0}
        >
          <Stack direction="column" spacing={3} p={4} width="100%">
            {channel.topic && (
              <Paper
                surfaceRole="card"
                elevation={app.settings?.preferEmbossed ? 5 : 1}
                borderRadius={12}
                p={3}
                direction="column"
                spacing={1}
              >
                <Typography level="body-xs" weight={700} textColor="secondary">
                  {t("forum.guidelines")}
                </Typography>
                <MarkdownRenderer
                  role="channel"
                  value={channel.topic}
                  spaceId={channel.spaceId}
                />
              </Paper>
            )}
            {composer && canPost ? (
              <ForumPostComposer
                forum={channel}
                initialTitle={composer.title}
                onClose={() => setComposer(null)}
              />
            ) : (
              <Input
                fullWidth
                size="lg"
                type="text"
                value={search}
                css={{ minHeight: 52, fontSize: "1.05rem" }}
                startDecorator={<MagnifyingGlassIcon size={22} />}
                endDecorator={
                  canPost ? (
                    <Button
                      startDecorator={<PlusIcon weight="bold" />}
                      onClick={() => openCreatePost(search.trim() || undefined)}
                    >
                      {t("forum.newPost")}
                    </Button>
                  ) : undefined
                }
                aria-label={
                  canPost ? t("forum.searchOrCreate") : t("forum.searchPosts")
                }
                placeholder={
                  canPost ? t("forum.searchOrCreate") : t("forum.searchPosts")
                }
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
            )}
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.5}
              flexWrap="wrap"
            >
              <Popover
                isOpen={sortMenuOpen}
                onOpenChange={setSortMenuOpen}
                placement="bottom"
                align="start"
                trigger={
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    css={{ borderRadius: 999 }}
                    startDecorator={<SortAscendingIcon weight="bold" />}
                    endDecorator={<CaretDownIcon weight="bold" />}
                  >
                    {t("forum.sortAndView")}
                  </Button>
                }
              >
                <Stack direction="column" spacing={3} p={3} minWidth={220}>
                  <Stack direction="column" spacing={1.5}>
                    <Typography
                      level="body-xs"
                      weight={700}
                      textColor="secondary"
                    >
                      {t("forum.sortBy")}
                    </Typography>
                    <RadioGroup
                      color="neutral"
                      value={String(effectiveSort)}
                      onChange={(_, value) =>
                        setSortOrder(Number(value) as ForumSortOrder)
                      }
                    >
                      <Radio
                        value={String(ForumSortOrder.LatestActivity)}
                        label={t("forum.sortLatestActivity")}
                      />
                      <Radio
                        value={String(ForumSortOrder.CreationDate)}
                        label={t("forum.sortCreationDate")}
                      />
                    </RadioGroup>
                  </Stack>
                  <Stack direction="column" spacing={1.5}>
                    <Typography
                      level="body-xs"
                      weight={700}
                      textColor="secondary"
                    >
                      {t("forum.viewAs")}
                    </Typography>
                    <RadioGroup
                      color="neutral"
                      value={String(effectiveLayout)}
                      onChange={(_, value) =>
                        setLayout(Number(value) as ForumLayout)
                      }
                    >
                      <Radio
                        value={String(ForumLayout.List)}
                        label={t("forum.layoutList")}
                      />
                      <Radio
                        value={String(ForumLayout.Gallery)}
                        label={t("forum.layoutGallery")}
                      />
                    </RadioGroup>
                  </Stack>
                </Stack>
              </Popover>
              {tags.map((tag) => (
                <ForumTagPill
                  key={tag.id}
                  tag={tag}
                  selected={selectedTagIds.includes(tag.id)}
                  onToggle={() => toggleTag(tag.id)}
                />
              ))}
            </Stack>
            {!isLoading && visiblePosts.length === 0 ? (
              <Stack
                direction="column"
                alignItems="center"
                spacing={1}
                py={6}
                textAlign="center"
              >
                <Typography level="title-md" weight={700}>
                  {posts.length === 0
                    ? t("forum.emptyTitle")
                    : t("forum.noMatches")}
                </Typography>
                {posts.length === 0 && (
                  <Typography level="body-sm" textColor="muted">
                    {t("forum.emptyBody")}
                  </Typography>
                )}
              </Stack>
            ) : (
              <Box
                display="grid"
                gap={theme.spacing(2)}
                css={{
                  gridTemplateColumns:
                    cardLayout === "gallery"
                      ? `repeat(auto-fill, minmax(${GALLERY_CARD_MIN_WIDTH}px, 1fr))`
                      : "minmax(0, 1fr)"
                }}
              >
                {visiblePosts.map((post) => (
                  <ForumPostCard
                    key={post.id}
                    post={post}
                    forum={forum}
                    layout={cardLayout}
                  />
                ))}
              </Box>
            )}
            <Box ref={sentinelRef} height={1} />
            {(isLoading || loadingArchived) && (
              <Stack direction="row" justifyContent="center" py={4}>
                <CircularProgress size="sm" />
              </Stack>
            )}
          </Stack>
        </Paper>
        {threadForChannel ? (
          <ThreadPanel key={threadForChannel.id} thread={threadForChannel} />
        ) : (
          app.memberListVisible && <MemberList />
        )}
      </Stack>
    </Stack>
  );
});
