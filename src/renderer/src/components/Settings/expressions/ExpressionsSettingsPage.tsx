import { isAnimatedUpload, jxlAccept } from "@utils/jxl";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsScrollParent } from "@components/Settings/SettingsScroll.context";
import { Tooltip } from "@components/Tooltip";
import { ExpressionEditor } from "@components/Expression/ExpressionEditor";
import { SoundEditor } from "@components/Expression/SoundEditor";
import { StickerEditor } from "@components/Expression/StickerEditor";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Snowflake } from "@mutualzz/client";
import {
  type APIExpression,
  ExpressionType,
  type HttpException
} from "@mutualzz/types";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import {
  EXPRESSION_LIMITS,
  sanitizeEmojiName,
  sanitizeEmojiNameInput
} from "@mutualzz/validators";
import {
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlayIcon,
  StopIcon,
  TrashIcon
} from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery } from "@tanstack/react-query";
import { generateHash } from "@utils/index";
import { observer } from "mobx-react-lite";
import { type ChangeEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Virtuoso } from "react-virtuoso";
import { useSoundPreview } from "./useSoundPreview";

interface Props {
  type: ExpressionType;
  space?: Space;
}

const rowDivider = `1px solid ${mixTransparent(typographyColorVar("primary"), 10)}`;

const TYPE_TEXT = {
  [ExpressionType.Emoji]: {
    limit: EXPRESSION_LIMITS.emoji,
    accept: "image/gif,image/png,image/jpeg,image/webp",
    uploadKey: "expressions.uploadEmoji",
    formatsKey: "expressions.emojiFormats",
    staticTitleKey: "expressions.emojis",
    animatedTitleKey: "expressions.animatedEmojis",
    emptyKey: "expressions.noEmojis",
    previewSize: 32
  },
  [ExpressionType.Sticker]: {
    limit: EXPRESSION_LIMITS.sticker,
    accept: "image/png,image/apng,image/gif,image/webp",
    uploadKey: "expressions.uploadSticker",
    formatsKey: "expressions.stickerFormats",
    staticTitleKey: "expressions.stickers",
    animatedTitleKey: "expressions.animatedStickers",
    emptyKey: "expressions.noStickers",
    previewSize: 48
  },
  [ExpressionType.Sound]: {
    limit: EXPRESSION_LIMITS.sound,
    accept: "audio/mpeg,audio/ogg,.mp3,.ogg",
    uploadKey: "expressions.uploadSound",
    formatsKey: "expressions.soundFormats",
    staticTitleKey: "expressions.sounds",
    animatedTitleKey: "expressions.sounds",
    emptyKey: "expressions.noSounds",
    previewSize: 0
  }
} as const;

type SoundPreview = ReturnType<typeof useSoundPreview>;

interface RowProps {
  expression: Expression;
  first: boolean;
  canEdit: boolean;
  canDelete: boolean;
  showAuthor: boolean;
  preview: SoundPreview;
}

interface EmojiNameFieldProps {
  expression: Expression;
  onDone: () => void;
}

const EmojiNameField = ({ expression, onDone }: EmojiNameFieldProps) => {
  const app = useAppStore();
  const { t } = useTranslation("settings");
  const [name, setName] = useState(expression.name);
  const [error, setError] = useState<string | null>(null);
  const finishedRef = useRef(false);

  const finish = () => {
    finishedRef.current = true;
    onDone();
  };

  const { mutate: rename, isPending } = useMutation({
    mutationKey: ["rename-emoji", expression.id],
    mutationFn: (newName: string) =>
      app.rest.patch(`/expressions/${expression.id}`, { name: newName }),
    onSuccess: finish,
    onError: (exception: HttpException) =>
      setError(exception.errors?.[0]?.message ?? exception.message)
  });

  const submit = () => {
    if (finishedRef.current || isPending) return;
    const finalName = sanitizeEmojiName(name);
    if (!finalName) {
      setError(t("expressions.nameEmpty"));
      return;
    }
    if (finalName === expression.name) {
      finish();
      return;
    }
    rename(finalName);
  };

  return (
    <Stack direction="column" spacing={0.5} minWidth={0}>
      <Input
        autoFocus
        type="text"
        size="sm"
        value={name}
        disabled={isPending}
        error={!!error}
        aria-label={t("expressions.expressionName")}
        startDecorator=":"
        endDecorator=":"
        onChange={(event) => {
          setName(sanitizeEmojiNameInput(event.target.value).slice(0, 32));
          setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
          if (event.key === "Escape") {
            event.stopPropagation();
            finish();
          }
        }}
        onBlur={submit}
      />
      {error && (
        <Typography level="body-xs" color="danger">
          {error}
        </Typography>
      )}
    </Stack>
  );
};

const ExpressionRow = observer(
  ({
    expression,
    first,
    canEdit,
    canDelete,
    showAuthor,
    preview
  }: RowProps) => {
    const { t } = useTranslation("settings");
    const { openModal } = useModal();
    const isEmoji = expression.type === ExpressionType.Emoji;
    const isSound = expression.type === ExpressionType.Sound;
    const isPlaying = preview.playingId === expression.id;
    const { previewSize } = TYPE_TEXT[expression.type];
    const label = isEmoji ? `:${expression.name}:` : expression.name;
    const author = showAuthor ? expression.author : undefined;
    const [renaming, setRenaming] = useState(false);

    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={3}
        px={4}
        py={2}
        css={{
          borderTop: first ? "none" : rowDivider,
          "&:hover": {
            backgroundColor: mixTransparent(typographyColorVar("primary"), 6)
          }
        }}
      >
        <Stack
          width={48}
          height={48}
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
        >
          {isSound ? (
            <Tooltip
              content={
                isPlaying
                  ? t("expressions.stopPreview")
                  : t("expressions.playPreview")
              }
            >
              <IconButton
                aria-label={
                  isPlaying
                    ? t("expressions.stopPreview")
                    : t("expressions.playPreview")
                }
                color={isPlaying ? "primary" : undefined}
                onClick={() =>
                  preview.toggle(
                    expression.id,
                    expression.soundUrl,
                    expression.volume ?? 1
                  )
                }
              >
                {isPlaying ? (
                  <StopIcon weight="fill" />
                ) : (
                  <PlayIcon weight="fill" />
                )}
              </IconButton>
            </Tooltip>
          ) : (
            <img
              alt={label}
              src={expression.url}
              loading="lazy"
              css={{
                maxWidth: previewSize,
                maxHeight: previewSize,
                objectFit: "contain"
              }}
            />
          )}
        </Stack>
        <Stack direction="column" flex={1} minWidth={0}>
          {renaming && isEmoji ? (
            <EmojiNameField
              expression={expression}
              onDone={() => setRenaming(false)}
            />
          ) : (
            <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
              {isSound && (expression.emojiId || expression.emojiName) && (
                <ForumTagEmoji
                  emojiId={expression.emojiId}
                  emojiName={expression.emojiName}
                  size={18}
                />
              )}
              <Typography
                level="body-md"
                fontWeight="bold"
                css={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {label}
              </Typography>
            </Stack>
          )}
          {isSound && expression.durationMs !== null && (
            <Typography level="body-xs" textColor="muted">
              {t("expressions.soundLength", {
                seconds: (expression.durationMs / 1000).toFixed(1)
              })}
            </Typography>
          )}
          {!isEmoji && expression.description && (
            <Typography
              level="body-xs"
              textColor="muted"
              css={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}
            >
              {expression.description}
            </Typography>
          )}
          {author && (
            <Typography level="body-xs" textColor="muted">
              {t("expressions.uploadedBy", { name: author.displayName })}
            </Typography>
          )}
        </Stack>
        {canEdit && !(isEmoji && renaming) && (
          <Tooltip content={t("expressions.edit")}>
            <IconButton
              aria-label={t("expressions.edit")}
              onClick={() =>
                isEmoji
                  ? setRenaming(true)
                  : isSound
                    ? openModal(
                        "sound-editor",
                        <SoundEditor sound={expression} />
                      )
                    : openModal(
                        "sticker-editor",
                        <StickerEditor sticker={expression} />
                      )
              }
              size="sm"
            >
              <PencilSimpleIcon weight="fill" />
            </IconButton>
          </Tooltip>
        )}
        {canDelete && (
          <Tooltip content={t("expressions.delete")}>
            <IconButton
              aria-label={t("expressions.delete")}
              onClick={() => expression.delete()}
              size="sm"
              color="danger"
            >
              <TrashIcon weight="fill" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    );
  }
);

interface SectionProps {
  title: string;
  expressions: Expression[];
  canEdit: (expression: Expression) => boolean;
  canDelete: (expression: Expression) => boolean;
  showAuthor: boolean;
  preview: SoundPreview;
}

const ExpressionSection = observer(
  ({
    title,
    expressions,
    canEdit,
    canDelete,
    showAuthor,
    preview
  }: SectionProps) => {
    const scrollParent = useSettingsScrollParent();
    if (expressions.length === 0 || !scrollParent) return null;

    return (
      <Stack direction="column" spacing={1.5}>
        <Typography level="body-sm" fontWeight="bold" textColor="muted">
          {title} — {expressions.length}
        </Typography>
        <SettingsCard px={0} py={0} spacing={0} overflow="hidden">
          <Virtuoso
            customScrollParent={scrollParent}
            data={expressions}
            computeItemKey={(_, expression) => expression.id}
            increaseViewportBy={300}
            itemContent={(index, expression) => (
              <ExpressionRow
                expression={expression}
                first={index === 0}
                canEdit={canEdit(expression)}
                canDelete={canDelete(expression)}
                showAuthor={showAuthor}
                preview={preview}
              />
            )}
          />
        </SettingsCard>
      </Stack>
    );
  }
);

export const ExpressionsSettingsPage = observer(({ type, space }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { openModal } = useModal();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const preview = useSoundPreview();

  const text = TYPE_TEXT[type];
  const accountId = app.account?.id;
  const isSoundPage = type === ExpressionType.Sound;
  const soundsSpaceId = space?.id;

  const { isLoading: loadingSounds } = useQuery({
    queryKey: ["soundboard-sounds", soundsSpaceId ?? "@me"],
    enabled: isSoundPage,
    queryFn: async () => {
      const sounds = await app.rest.get<APIExpression[]>(
        "/soundboard/sounds",
        soundsSpaceId ? { spaceId: soundsSpaceId } : {}
      );
      app.expressions.addAll(sounds);
      return sounds;
    }
  });

  const all = space
    ? Array.from(space.expressions.values()).filter(
        (expression) =>
          expression.type === type && expression.spaceId === space.id
      )
    : app.expressions.all.filter(
        (expression) =>
          expression.type === type &&
          expression.authorId === accountId &&
          !expression.spaceId
      );

  const query = search.trim().toLowerCase();
  const visible = query
    ? all.filter((expression) => expression.name.toLowerCase().includes(query))
    : all;
  const staticExpressions = visible.filter(
    (expression) => isSoundPage || !expression.animated
  );
  const animatedExpressions = visible.filter(
    (expression) => !isSoundPage && expression.animated
  );

  const me = space?.members.me;
  const canUpload = space
    ? (me?.hasAnyPermission(["ManageExpressions", "CreateExpressions"]) ??
      false)
    : true;
  const canManage = space
    ? (me?.hasPermission("ManageExpressions") ?? false)
    : true;
  const canDelete = (expression: Expression) =>
    canManage || expression.authorId === accountId;
  const canEdit = (expression: Expression) =>
    canManage || (expression.authorId === accountId && canUpload);
  const isFull = all.length >= text.limit;

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !accountId) return;

    if (isSoundPage) {
      openModal("sound-editor", <SoundEditor file={file} space={space} />);
      return;
    }

    if (type === ExpressionType.Sticker) {
      openModal("sticker-editor", <StickerEditor file={file} space={space} />);
      return;
    }

    const animated = await isAnimatedUpload(file);
    const hash = await generateHash(await file.arrayBuffer(), animated);

    openModal(
      "expression-editor",
      <ExpressionEditor
        expression={{
          id: Snowflake.generate(),
          type,
          name: file.name.split(".")[0],
          assetHash: hash,
          spaceId: space?.id ?? null,
          authorId: accountId,
          animated,
          flags: 0n,
          createdAt: new Date()
        }}
        file={file}
      />
    );
  };

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="row" alignItems="center" spacing={3}>
        <Input
          startDecorator={<MagnifyingGlassIcon />}
          placeholder={t("expressions.searchPlaceholder")}
          aria-label={t("expressions.searchPlaceholder")}
          fullWidth
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {canUpload && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={
                isSoundPage ? text.accept : `${text.accept}${jxlAccept()}`
              }
              onChange={handleUpload}
              multiple={false}
              css={{ display: "none" }}
            />
            <Button
              color="primary"
              disabled={isFull}
              onClick={() => fileInputRef.current?.click()}
              css={{ flexShrink: 0 }}
            >
              {t(text.uploadKey)}
            </Button>
          </>
        )}
      </Stack>

      <Typography level="body-xs" textColor="muted">
        {t(text.formatsKey)}{" "}
        {t("expressions.usage", { used: all.length, limit: text.limit })}
      </Typography>

      {all.length === 0 || visible.length === 0 ? (
        <SettingsCard>
          <Typography
            level="body-sm"
            textColor="muted"
            textAlign="center"
            py={6}
          >
            {isSoundPage && loadingSounds
              ? t("expressions.loadingSounds")
              : all.length === 0
                ? t(text.emptyKey)
                : t("expressions.noMatch")}
          </Typography>
        </SettingsCard>
      ) : (
        <>
          <ExpressionSection
            title={t(text.staticTitleKey)}
            expressions={staticExpressions}
            canEdit={canEdit}
            canDelete={canDelete}
            showAuthor={!!space}
            preview={preview}
          />
          <ExpressionSection
            title={t(text.animatedTitleKey)}
            expressions={animatedExpressions}
            canEdit={canEdit}
            canDelete={canDelete}
            showAuthor={!!space}
            preview={preview}
          />
        </>
      )}
    </Stack>
  );
});
