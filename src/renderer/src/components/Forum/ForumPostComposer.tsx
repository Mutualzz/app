import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { ForumTagPicker } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useForum } from "@hooks/useForum";
import { useAppStore } from "@hooks/useStores";
import { FORUM_POST_MAX_TAGS } from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import {
  Box,
  Button,
  Checkbox,
  IconSlot,
  Popover,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  ChatsTeardropIcon,
  FileIcon,
  ImageSquareIcon,
  SmileyIcon,
  XIcon
} from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import { type PickerEmoji } from "@utils/emojis/emojiPickerData";
import { type SkinTone } from "@utils/emojis/emojiSprite";
import { getEmoji, insertCustomEmoji, insertEmoji } from "@utils/emojis/emojis";
import {
  MarkdownInput,
  type MarkdownInputHandle
} from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ReactEditor } from "slate-react";
import { useMutation } from "@tanstack/react-query";
import { formatBytes } from "@utils/formatBytes";
import { sortedForumTags } from "@utils/forums";
import { errorMessage, openThread } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const MAX_ATTACHMENTS = 10;
const SKIN_MODIFIERS: Record<string, string> = {
  "1F3FB": "\u{1F3FB}",
  "1F3FC": "\u{1F3FC}",
  "1F3FD": "\u{1F3FD}",
  "1F3FE": "\u{1F3FE}",
  "1F3FF": "\u{1F3FF}"
};
const POST_TITLE_MAX_LENGTH = 100;
const POST_CONTENT_MAX_LENGTH = 4000;
const ATTACH_TILE_SIZE = 72;

const TitleInput = styled("input")(({ theme }) => ({
  width: "100%",
  border: 0,
  outline: "none",
  background: "transparent",
  padding: 0,
  color: theme.typography.colors.primary,
  fontFamily: "inherit",
  fontSize: "1.25rem",
  fontWeight: 600,
  lineHeight: 1.4,
  "&::placeholder": {
    color: theme.typography.colors.muted
  }
}));

const AttachTile = styled("button")(({ theme }) => ({
  width: ATTACH_TILE_SIZE,
  height: ATTACH_TILE_SIZE,
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 10,
  cursor: "pointer",
  color: theme.typography.colors.secondary,
  border: `1px solid ${formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })}`,
  background: formatColor(theme.colors.neutral, { alpha: 10, format: "hexa" }),
  "&:hover": {
    background: formatColor(theme.colors.neutral, { alpha: 18, format: "hexa" })
  }
}));

interface PickedFile {
  file: File;
  spoiler: boolean;
}

interface Props {
  forum: Channel;
  initialTitle?: string;
  onClose: () => void;
}

export const ForumPostComposer = observer(
  ({ forum, initialTitle, onClose }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const { data: forumData } = useForum(forum.id);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const titleRef = useRef<HTMLInputElement>(null);
    const messageRef = useRef<MarkdownInputHandle>(null);
    const [name, setName] = useState(initialTitle ?? "");
    const [content, setContent] = useState("");
    const [tagIds, setTagIds] = useState<string[]>([]);
    const [files, setFiles] = useState<PickedFile[]>([]);
    const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
    const [emojiTab, setEmojiTab] = useState<"emoji" | "gifs" | "stickers">(
      "emoji"
    );

    const me = forum.space?.members.me;
    const canManage = !!me?.canManageThreads(forum);
    const canAttach = !!me?.hasAnyPermission(["AttachFiles"], forum);
    const tags = sortedForumTags(forumData?.tags);
    const needsTag = forum.requiresTag && tags.length > 0;
    const canSubmit =
      name.trim().length > 0 &&
      (content.trim().length > 0 || files.length > 0) &&
      (!needsTag || tagIds.length > 0);

    useEffect(() => {
      if (initialTitle) messageRef.current?.focus();
      else titleRef.current?.focus();
    }, [initialTitle]);

    const { mutate: create, isPending } = useMutation({
      mutationKey: ["create-forum-post", forum.id],
      mutationFn: () =>
        app.channels.createForumPost(forum.id, {
          name: name.trim(),
          content: content.trim(),
          appliedTagIds: tagIds,
          files: files.map((picked) => picked.file),
          spoilers: files.map((picked) => picked.spoiler)
        }),
      onSuccess: (post) => {
        onClose();
        void openThread(app, post.id);
      },
      onError: (error) =>
        toast.error(errorMessage(error, t("forum.postFailed")))
    });

    const submit = () => {
      if (!canSubmit || isPending) return;
      create();
    };

    const addFiles = (list: FileList | null) => {
      if (!list) return;
      setFiles((previous) =>
        [
          ...previous,
          ...Array.from(list).map((file) => ({ file, spoiler: false }))
        ].slice(0, MAX_ATTACHMENTS)
      );
    };

    const handleSelectEmoji = (
      pickerEmoji: PickerEmoji,
      skinTone: SkinTone
    ) => {
      const emoji = getEmoji(pickerEmoji.shortName);
      if (!emoji) return;
      const modifier = skinTone ? SKIN_MODIFIERS[skinTone] : undefined;
      const variant = modifier
        ? emoji.skins?.find((skin) => skin.emoji.includes(modifier))
        : undefined;
      const editor = messageRef.current?.editor;
      if (!editor) return;
      ReactEditor.focus(editor);
      insertEmoji(editor, variant ?? emoji, false);
      setEmojiPickerOpen(false);
    };

    const handleSelectCustomEmoji = (emoji: Expression) => {
      const editor = messageRef.current?.editor;
      if (!editor) return;
      ReactEditor.focus(editor);
      insertCustomEmoji(editor, emoji, false);
      setEmojiPickerOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending && !emojiPickerOpen) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        submit();
      }
    };

    return (
      <Paper
        surfaceRole="card"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        borderRadius={12}
        direction="column"
        onKeyDown={handleKeyDown}
      >
        <Stack direction="row" spacing={3} p={4} alignItems="flex-start">
          <IconButton
            size="sm"
            variant="plain"
            aria-label={tCommon("close")}
            disabled={isPending}
            onClick={onClose}
          >
            <XIcon weight="bold" />
          </IconButton>
          <Stack direction="column" spacing={1.5} flex={1} minWidth={0}>
            <TitleInput
              ref={titleRef}
              value={name}
              maxLength={POST_TITLE_MAX_LENGTH}
              placeholder={t("forum.postTitle")}
              aria-label={t("forum.postTitle")}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
                  event.preventDefault();
                  messageRef.current?.focus();
                }
              }}
            />
            <MarkdownInput
              ref={messageRef}
              variant="plain"
              value={content}
              onChange={setContent}
              maxLength={POST_CONTENT_MAX_LENGTH}
              placeholder={t("forum.postMessagePlaceholder")}
              emojiPicker={false}
              gifPicker={false}
              stickerPicker={false}
              onPasteFiles={(pasted) => {
                if (!canAttach) return;
                setFiles((previous) =>
                  [
                    ...previous,
                    ...pasted.map((file) => ({ file, spoiler: false }))
                  ].slice(0, MAX_ATTACHMENTS)
                );
              }}
              css={{ maxHeight: "40vh", overflowY: "auto" }}
            />
            {files.length > 0 && (
              <Stack direction="column" spacing={1}>
                {files.map((picked, index) => (
                  <Stack
                    key={`${picked.file.name}-${index}`}
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                  >
                    <IconSlot size={16}>
                      <FileIcon weight="fill" />
                    </IconSlot>
                    <Typography
                      level="body-sm"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      whiteSpace="nowrap"
                      flex={1}
                      minWidth={0}
                    >
                      {picked.file.name}
                    </Typography>
                    <Typography level="body-xs" textColor="muted">
                      {formatBytes(picked.file.size)}
                    </Typography>
                    <Checkbox
                      size="sm"
                      label={t("forum.spoiler")}
                      checked={picked.spoiler}
                      onChange={(event) =>
                        setFiles((previous) =>
                          previous.map((entry, entryIndex) =>
                            entryIndex === index
                              ? { ...entry, spoiler: event.target.checked }
                              : entry
                          )
                        )
                      }
                    />
                    <IconButton
                      size="sm"
                      variant="plain"
                      aria-label={t("forum.removeFile")}
                      onClick={() =>
                        setFiles((previous) =>
                          previous.filter(
                            (_entry, entryIndex) => entryIndex !== index
                          )
                        )
                      }
                    >
                      <XIcon weight="bold" />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            )}
          </Stack>
          {canAttach && files.length < MAX_ATTACHMENTS && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                hidden
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <Tooltip content={t("forum.attachFiles")}>
                <AttachTile
                  type="button"
                  aria-label={t("forum.attachFiles")}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageSquareIcon size={28} weight="fill" />
                </AttachTile>
              </Tooltip>
            </>
          )}
        </Stack>
        <Box
          css={{
            borderTop: `1px solid ${formatColor(theme.colors.neutral, {
              alpha: 16,
              format: "hexa"
            })}`
          }}
        />
        <Stack
          direction="row"
          alignItems="center"
          spacing={3}
          px={4}
          py={3}
          flexWrap="wrap"
        >
          <Popover
            isOpen={emojiPickerOpen}
            onOpenChange={setEmojiPickerOpen}
            placement="top"
            align="start"
            trigger={
              <Tooltip content={t("composer.emojiPicker")}>
                <IconButton
                  variant="plain"
                  aria-label={t("composer.openEmojiPicker")}
                  aria-expanded={emojiPickerOpen}
                >
                  <SmileyIcon weight="fill" size={22} />
                </IconButton>
              </Tooltip>
            }
          >
            <EmojiPicker
              onSelectEmoji={handleSelectEmoji}
              onSelectCustomEmoji={handleSelectCustomEmoji}
              activeTab={emojiTab}
              onTabChange={setEmojiTab}
              disableGif
              disableStickers
            />
          </Popover>
          <Box flex={1} minWidth={0}>
            {tags.length > 0 && (
              <Stack direction="column" spacing={1}>
                <Typography level="body-xs" weight={600} textColor="secondary">
                  {needsTag ? t("forum.tagsRequired") : t("forum.tags")}
                </Typography>
                <ForumTagPicker
                  tags={tags}
                  value={tagIds}
                  onChange={setTagIds}
                  canUseModerated={canManage}
                  max={FORUM_POST_MAX_TAGS}
                />
              </Stack>
            )}
          </Box>
          <Button
            color="primary"
            startDecorator={<ChatsTeardropIcon weight="fill" />}
            loading={isPending}
            disabled={!canSubmit}
            onClick={submit}
          >
            {t("forum.post")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
