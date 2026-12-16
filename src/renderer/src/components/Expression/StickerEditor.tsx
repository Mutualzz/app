import { Button } from "@components/Button";
import {
  ForumEmojiPicker,
  type ForumEmojiValue
} from "@components/Forum/ForumEmojiPicker";
import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType, type HttpException } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  sanitizeStickerName,
  sanitizeStickerNameInput,
  STICKER_MAX_BYTES,
  STICKER_MAX_DIMENSION
} from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type Props =
  | { file: File; space?: Space; sticker?: undefined }
  | { sticker: Expression; file?: undefined; space?: undefined };

interface Errors {
  name?: string;
  description?: string;
  tags?: string;
  general?: string;
}

const NAME_MAX_LENGTH = 32;
const CUSTOM_EMOJI_TAG = /^\d{5,}$/;

const relatedEmojiFromTags = (
  tags: string | null | undefined
): ForumEmojiValue | null => {
  if (!tags) return null;
  return CUSTOM_EMOJI_TAG.test(tags)
    ? { emojiId: tags, emojiName: null }
    : { emojiId: null, emojiName: tags };
};
const DESCRIPTION_MAX_LENGTH = 100;

export const StickerEditor = observer(({ file, space, sticker }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const { closeModal } = useModal();

  const [previewUrl, setPreviewUrl] = useState<string>();
  const [name, setName] = useState(() =>
    sanitizeStickerName(
      sticker ? sticker.name : file.name.replace(/\.[^.]+$/, "")
    ).slice(0, NAME_MAX_LENGTH)
  );
  const [description, setDescription] = useState(
    () => sticker?.description ?? ""
  );
  const [relatedEmoji, setRelatedEmoji] = useState<ForumEmojiValue | null>(() =>
    relatedEmojiFromTags(sticker?.tags)
  );
  const [errors, setErrors] = useState<Errors>({});

  const tooLarge = !!file && file.size > STICKER_MAX_BYTES;

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const imageUrl = sticker ? sticker.url : previewUrl;

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["save-sticker", sticker?.id ?? space?.id, file?.name],
    mutationFn: (data: FormData | Record<string, string | null>) =>
      data instanceof FormData
        ? app.rest.putFormData("/expressions", data)
        : app.rest.patch(`/expressions/${sticker!.id}`, data),
    onSuccess: () => closeModal(),
    onError: (error: HttpException) => {
      const fieldErrors: Errors = {};
      for (const fieldError of error.errors ?? [])
        fieldErrors[fieldError.path as keyof Errors] = fieldError.message;
      if (Object.keys(fieldErrors).length === 0)
        fieldErrors.general = error.message;
      setErrors(fieldErrors);
    }
  });

  const handleSave = () => {
    const finalName = sanitizeStickerName(name);
    const finalDescription = description.trim();

    if (finalName === "") {
      setErrors({ name: t("expressions.nameEmpty") });
      return;
    }

    if (sticker) {
      save({
        name: finalName,
        description: finalDescription || null,
        tags: relatedEmoji?.emojiId ?? relatedEmoji?.emojiName ?? null
      });
      return;
    }

    const formData = new FormData();
    formData.append("expression", file);
    formData.append("name", finalName);
    formData.append("type", ExpressionType.Sticker.toString());
    if (space) formData.append("spaceId", space.id);
    if (finalDescription) formData.append("description", finalDescription);
    const relatedEmojiTag = relatedEmoji?.emojiId ?? relatedEmoji?.emojiName;
    if (relatedEmojiTag) formData.append("tags", relatedEmojiTag);

    save(formData);
  };

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={8}
      direction="row"
      px={5}
      py={4}
      spacing={5}
      minWidth={{ xs: "90vw", md: 720 }}
    >
      <Stack direction="column" spacing={2} alignItems="center">
        <Stack
          width={STICKER_MAX_DIMENSION}
          height={STICKER_MAX_DIMENSION}
          alignItems="center"
          justifyContent="center"
          css={{
            borderRadius: 8,
            backgroundImage: `
              linear-gradient(45deg, ${theme.colors.surface} 25%, transparent 25%),
              linear-gradient(-45deg, ${theme.colors.surface} 25%, transparent 25%),
              linear-gradient(45deg, transparent 75%, ${theme.colors.surface} 75%),
              linear-gradient(-45deg, transparent 75%, ${theme.colors.surface} 75%)
            `,
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
            backgroundColor: theme.colors.background
          }}
        >
          {imageUrl && (
            <img
              alt={name}
              src={imageUrl}
              css={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain"
              }}
            />
          )}
        </Stack>
        <Typography level="body-xs" textColor="muted" textAlign="center">
          {t("expressions.stickerPreviewHint")}
        </Typography>
      </Stack>

      <Stack direction="column" flex={1} spacing={3} minWidth={0}>
        <Typography level="h5" fontWeight="bold">
          {sticker
            ? t("expressions.editStickerTitle")
            : t("expressions.uploadStickerTitle")}
        </Typography>

        <InputWithLabel
          name="name"
          type="text"
          label={t("expressions.stickerName")}
          placeholder={t("expressions.stickerNamePlaceholder")}
          value={name}
          apiError={errors.name}
          onChange={(event) =>
            setName(
              sanitizeStickerNameInput(event.target.value).slice(
                0,
                NAME_MAX_LENGTH
              )
            )
          }
        />

        <InputWithLabel
          name="description"
          type="text"
          label={t("expressions.stickerDescription")}
          description={t("expressions.stickerDescriptionHint")}
          placeholder={t("expressions.stickerDescriptionPlaceholder")}
          value={description}
          apiError={errors.description}
          onChange={(event) =>
            setDescription(event.target.value.slice(0, DESCRIPTION_MAX_LENGTH))
          }
        />

        <Stack direction="column" spacing={0.5}>
          <Typography fontWeight={500} level="body-md">
            {t("expressions.relatedEmoji")}
          </Typography>
          <Stack direction="row" alignItems="center" spacing={2}>
            <ForumEmojiPicker
              value={relatedEmoji}
              label={t("expressions.relatedEmoji")}
              onChange={setRelatedEmoji}
              customEmojiFilter={() => true}
            />
            <Typography level="body-sm" textColor="muted">
              {t("expressions.relatedEmojiHint")}
            </Typography>
          </Stack>
          {errors.tags && (
            <Typography level="body-sm" color="danger">
              {errors.tags}
            </Typography>
          )}
        </Stack>

        {!sticker && (
          <Typography level="body-xs" textColor="muted">
            {t("expressions.stickerFormats")}
          </Typography>
        )}

        {(tooLarge || errors.general) && (
          <Typography level="body-sm" color="danger">
            {tooLarge ? t("expressions.stickerTooLarge") : errors.general}
          </Typography>
        )}

        <Stack direction="row" spacing={2} justifyContent="flex-end" mt="auto">
          <Button variant="plain" onClick={() => closeModal()}>
            {tCommon("cancel")}
          </Button>
          <Button
            color="primary"
            disabled={isPending || tooLarge}
            onClick={handleSave}
          >
            {isPending
              ? t("expressions.saving")
              : sticker
                ? t("expressions.save")
                : t("expressions.upload")}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
});
