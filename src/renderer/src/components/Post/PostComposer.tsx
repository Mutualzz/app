import { canPreviewImage, withJxlType } from "@utils/jxl";
import { Paper } from "@components/Paper";
import { IconButton } from "@components/IconButton";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Button, Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  MarkdownInput,
  type MarkdownInputHandle
} from "@components/Markdown/MarkdownInput/MarkdownInput";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from "react";
import { type Editor } from "slate";
import { ReactEditor } from "slate-react";
import type { Expression } from "@stores/objects/Expression";
import {
  CalendarIcon,
  CalendarPlusIcon,
  FileIcon,
  WarningCircleIcon,
  ImageIcon,
  XIcon
} from "@phosphor-icons/react";
import { Tooltip } from "../Tooltip";
import { useTranslation } from "react-i18next";
import { formatBytes } from "@utils/formatBytes";
import {
  formatResetTime,
  UPLOAD_QUOTA_QUERY_KEY,
  useUploadQuota
} from "@hooks/useUploadQuota";

interface Props {
  onPosted?: () => void;
}

export interface PostComposerHandle {
  addFiles: (incoming: FileList | File[] | null | undefined) => void;
}

const MAX_STICKERS = 3;

const ACCEPTED_MIME_TYPE_LIST = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/jxl",
  ".jxl",
  "video/mp4",
  "video/webm"
];

const ACCEPTED_MIME_TYPES = ACCEPTED_MIME_TYPE_LIST.join(",");
const ACCEPTED_MIME_TYPE_SET = new Set(ACCEPTED_MIME_TYPE_LIST);

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const MAX_FILES = 10;

function toDatetimeLocalValue(date: Date) {
  const pad = (n: number) => n.toString().padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const PostComposer = observer(
  forwardRef<PostComposerHandle, Props>(function PostComposer(
    { onPosted },
    ref
  ) {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t, i18n } = useTranslation("chat");
    const queryClient = useQueryClient();
    const [content, setContent] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [stickers, setStickers] = useState<Expression[]>([]);
    const [showScheduler, setShowScheduler] = useState(false);
    const [scheduledFor, setScheduledFor] = useState("");
    const [markNsfw, setMarkNsfw] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = useRef<MarkdownInputHandle>(null);

    const previewUrls = useMemo(
      () =>
        files.map((file) =>
          canPreviewImage(file) ? URL.createObjectURL(file) : null
        ),
      [files]
    );

    const selectedUploadBytes = files.reduce(
      (total, file) => total + file.size,
      0
    );
    const { data: uploadQuota } = useUploadQuota(null, files.length > 0);
    const isOverUploadQuota =
      !!uploadQuota &&
      !uploadQuota.exempt &&
      selectedUploadBytes > uploadQuota.remaining;

    useEffect(
      () => () => previewUrls.forEach((url) => url && URL.revokeObjectURL(url)),
      [previewUrls]
    );

    const { mutate: submit, isPending } = useMutation({
      mutationFn: (opts: {
        content: string;
        files: File[];
        scheduledFor?: Date;
        expressionIds?: string[];
        nsfw: boolean;
        editor?: Editor | null;
      }) =>
        app.posts.createPost(
          opts.content,
          opts.files,
          opts.scheduledFor,
          opts.expressionIds,
          opts.nsfw
        ),
      onSuccess: (_data, variables) => {
        setContent("");
        setFiles([]);
        setStickers([]);
        setScheduledFor("");
        setShowScheduler(false);
        setMarkNsfw(false);

        const editor = variables.editor;
        editor?.select({ anchor: editor.start([]), focus: editor.end([]) });
        editor?.removeNodes();
        editor?.delete();
        editor?.insertNode({ type: "line", children: [{ text: "" }] });

        if (variables.files.length > 0)
          queryClient.invalidateQueries({ queryKey: UPLOAD_QUOTA_QUERY_KEY });

        onPosted?.();
      }
    });

    const addFiles = (incoming: FileList | File[] | null | undefined) => {
      if (!incoming) return;

      const next = Array.from(incoming)
        .map(withJxlType)
        .filter(
          (file) =>
            (!file.type || ACCEPTED_MIME_TYPE_SET.has(file.type)) &&
            file.size <= MAX_FILE_SIZE
        );
      if (next.length === 0) return;

      setFiles((prev) => [...prev, ...next].slice(0, MAX_FILES));
    };

    useImperativeHandle(ref, () => ({ addFiles }));

    const removeFile = (index: number) => {
      setFiles((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSelectSticker = (sticker: Expression) => {
      setStickers((prev) => {
        if (prev.some((s) => s.id === sticker.id)) return prev;
        if (prev.length >= MAX_STICKERS) return prev;
        return [...prev, sticker];
      });
    };

    const handleRemoveSticker = (stickerId: string) => {
      setStickers((prev) => prev.filter((s) => s.id !== stickerId));
    };

    const handleGifUrl = (url?: string) => {
      if (!url) return;
      const editor = inputRef.current?.editor;
      if (!editor) return;

      ReactEditor.focus(editor);
      editor.select(editor.end([]));
      const needsSpace = content.length > 0 && !/\s$/.test(content);
      editor.insertText(`${needsSpace ? " " : ""}${url}`);
    };

    return (
      <Paper
        direction="column"
        p={3}
        spacing={2.5}
        width="100%"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        surfaceRole="card"
        borderRadius={12}
      >
        {stickers.length > 0 && (
          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            borderBottom={`1px solid ${theme.colors.surface}`}
            pb={1.5}
          >
            {stickers.map((sticker) => (
              <Stack
                key={sticker.id}
                position="relative"
                alignItems="center"
                justifyContent="center"
              >
                <img
                  src={sticker.url}
                  alt={sticker.name}
                  style={{ width: 80, height: 80, objectFit: "contain" }}
                />
                <Tooltip content={t("composer.removeSticker")}>
                  <IconButton
                    variant="plain"
                    size="sm"
                    onClick={() => handleRemoveSticker(sticker.id)}
                    style={{ position: "absolute", top: -4, right: -4 }}
                    aria-label={t("composer.removeSticker")}
                  >
                    <XIcon size={14} />
                  </IconButton>
                </Tooltip>
              </Stack>
            ))}
          </Stack>
        )}

        <Stack direction="row" spacing={2} alignItems="flex-start">
          <UserAvatar user={app.account} />
          <Stack flex={1} minWidth={0} direction="column">
            <MarkdownInput
              ref={inputRef}
              variant="plain"
              value={content}
              onChange={setContent}
              placeholder={t("feed.composer.placeholder")}
              mentions={false}
              gifPicker
              stickerPicker
              onSendMessage={handleGifUrl}
              onSelectSticker={handleSelectSticker}
              onPasteFiles={addFiles}
            />
          </Stack>
        </Stack>

        {files.length > 0 && (
          <Stack
            direction="row"
            spacing={2.5}
            pb={1}
            css={{
              overflowX: "auto"
            }}
          >
            {files.map((file, index) => {
              const isImage = file.type.startsWith("image/");
              const previewUrl = previewUrls[index];

              return (
                <div
                  key={`${file.name}-${index}`}
                  style={{ position: "relative", flexShrink: 0 }}
                >
                  {isImage && previewUrl ? (
                    <Paper
                      borderRadius={8}
                      width={64}
                      height={64}
                      overflow="hidden"
                    >
                      <img
                        src={previewUrl}
                        alt={file.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover"
                        }}
                      />
                    </Paper>
                  ) : (
                    <Paper
                      direction="row"
                      alignItems="center"
                      spacing={0.5}
                      p={0.75}
                      borderRadius={8}
                      elevation={app.settings?.preferEmbossed ? 5 : 1}
                      maxWidth={160}
                      minWidth={120}
                      height="100%"
                    >
                      <FileIcon
                        size={16}
                        color={theme.colors.info}
                        style={{ flexShrink: 0 }}
                      />
                      <Stack
                        spacing={0}
                        direction="column"
                        flex={1}
                        minWidth={0}
                      >
                        <Typography
                          level="body-xs"
                          fontWeight="semiBold"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                        >
                          {file.name}
                        </Typography>
                        <Typography level="body-xs" textColor="muted">
                          {formatBytes(file.size)}
                        </Typography>
                      </Stack>
                    </Paper>
                  )}
                  <Tooltip content={t("composer.removeAttachment")}>
                    <IconButton
                      variant="solid"
                      size="sm"
                      color="danger"
                      onClick={() => removeFile(index)}
                      style={{
                        position: "absolute",
                        top: 0,
                        right: -2,
                        zIndex: 1,
                        minWidth: 16,
                        width: 16,
                        height: 16
                      }}
                      aria-label={t("composer.removeAttachment")}
                    >
                      <XIcon size={8} />
                    </IconButton>
                  </Tooltip>
                </div>
              );
            })}
          </Stack>
        )}

        {files.length > 0 && uploadQuota && !uploadQuota.exempt && (
          <Typography
            level="body-xs"
            textColor={isOverUploadQuota ? undefined : "muted"}
            css={isOverUploadQuota ? { color: theme.colors.danger } : undefined}
          >
            {isOverUploadQuota
              ? t("composer.uploadQuotaOver", {
                  remaining: formatBytes(uploadQuota.remaining),
                  time: formatResetTime(uploadQuota.resetsAt, i18n.language)
                })
              : t("composer.uploadQuotaLeft", {
                  remaining: formatBytes(uploadQuota.remaining),
                  limit: formatBytes(uploadQuota.limit)
                })}
          </Typography>
        )}

        {showScheduler && (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Input
              type="datetime-local"
              size="sm"
              fullWidth
              value={scheduledFor}
              min={toDatetimeLocalValue(new Date())}
              onChange={setScheduledFor}
            />
            {scheduledFor && (
              <Tooltip content={t("feed.composer.clearScheduledTime")}>
                <IconButton
                  size="sm"
                  onClick={() => setScheduledFor("")}
                  aria-label={t("feed.composer.clearScheduledTime")}
                >
                  <XIcon size={12} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )}

        <Stack
          direction="row"
          justifyContent="space-between"
          spacing={2.5}
          alignItems="center"
          pt={2}
          css={{
            borderTop: `1px solid ${formatColor(theme.colors.neutral, {
              alpha: 16,
              format: "hexa"
            })}`
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED_MIME_TYPES}
              style={{ display: "none" }}
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Tooltip content={t("feed.composer.addMedia")} placement="bottom">
              <IconButton
                disabled={files.length >= MAX_FILES}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon />
              </IconButton>
            </Tooltip>

            <Tooltip
              content={t("feed.composer.schedulePost")}
              placement="bottom"
            >
              <IconButton
                onClick={() => setShowScheduler((prev) => !prev)}
                aria-label={t("feed.composer.schedulePost")}
              >
                <CalendarPlusIcon weight={showScheduler ? "fill" : "regular"} />
              </IconButton>
            </Tooltip>

            <Tooltip
              content={t("feed.composer.viewScheduled")}
              placement="bottom"
            >
              <IconButton onClick={() => app.openInbox("scheduled")}>
                <CalendarIcon />
              </IconButton>
            </Tooltip>

            {app.settings?.nsfwEnabled && (
              <Tooltip
                content={
                  markNsfw
                    ? t("feed.composer.markedNsfw")
                    : t("feed.composer.markNsfw")
                }
                placement="bottom"
              >
                <IconButton
                  color={markNsfw ? "danger" : undefined}
                  onClick={() => setMarkNsfw((previous) => !previous)}
                  aria-label={t("feed.composer.markNsfw")}
                  aria-pressed={markNsfw}
                >
                  <WarningCircleIcon weight={markNsfw ? "fill" : "regular"} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>

          <Button
            disabled={
              (!content.trim() &&
                files.length === 0 &&
                stickers.length === 0) ||
              isPending ||
              isOverUploadQuota ||
              (!!scheduledFor && new Date(scheduledFor).getTime() <= Date.now())
            }
            color="success"
            onClick={() =>
              submit({
                content: content.trim(),
                files,
                scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
                expressionIds: stickers.map((s) => s.id),
                nsfw: markNsfw && !!app.settings?.nsfwEnabled,
                editor: inputRef.current?.editor ?? null
              })
            }
          >
            {scheduledFor
              ? t("feed.composer.schedule")
              : t("feed.composer.post")}
          </Button>
        </Stack>
      </Paper>
    );
  })
);
