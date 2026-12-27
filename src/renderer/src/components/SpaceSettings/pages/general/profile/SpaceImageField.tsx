import { imageExtensions } from "@utils/jxl";
import { FileUploader } from "@mateie/react-drag-drop-files";
import { formatColor } from "@mutualzz/ui-core";
import { Button, Stack, useTheme } from "@mutualzz/ui-web";
import {
  ArrowCounterClockwiseIcon,
  TrashIcon,
  UploadSimpleIcon
} from "@phosphor-icons/react";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";

export interface SpaceImageDraft {
  file: File | null;
  remove: boolean;
}

export const EMPTY_IMAGE_DRAFT: SpaceImageDraft = { file: null, remove: false };

export const isImageDraftDirty = (draft: SpaceImageDraft) =>
  draft.file !== null || draft.remove;

interface Props {
  currentUrl: string | null;
  draft: SpaceImageDraft;
  onChange: (draft: SpaceImageDraft) => void;
  disabled?: boolean;
  width: number | string;
  height: number;
  fallbackColor?: string | null;
}

export const useImageDraftPreview = (
  currentUrl: string | null,
  draft: SpaceImageDraft
) => {
  const fileUrl = useMemo(
    () => (draft.file ? URL.createObjectURL(draft.file) : null),
    [draft.file]
  );

  useEffect(
    () => () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    },
    [fileUrl]
  );

  if (draft.remove) return null;
  return fileUrl ?? currentUrl;
};

export const SpaceImageField = ({
  currentUrl,
  draft,
  onChange,
  disabled,
  width,
  height,
  fallbackColor
}: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const previewUrl = useImageDraftPreview(currentUrl, draft);
  const hasImage = previewUrl !== null;

  const onUpload = (file: File | File[]) => {
    const picked = Array.isArray(file) ? file[0] : file;
    if (picked) onChange({ file: picked, remove: false });
  };

  return (
    <Stack direction="column" spacing={1.5}>
      <Stack
        width={width}
        height={height}
        borderRadius={8}
        overflow="hidden"
        css={{
          backgroundColor: fallbackColor ?? theme.colors.surface,
          border: `1px solid ${formatColor(theme.colors.neutral, { alpha: 8, format: "hexa" })}`
        }}
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt=""
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        )}
      </Stack>
      <Stack direction="row" spacing={1} flexWrap="wrap">
        <FileUploader
          types={imageExtensions()}
          handleChange={onUpload}
          disabled={disabled}
        >
          <Button
            size="sm"
            variant="soft"
            color="neutral"
            startDecorator={<UploadSimpleIcon weight="bold" />}
            disabled={disabled}
          >
            {hasImage ? t("profile.changeImage") : t("profile.uploadImage")}
          </Button>
        </FileUploader>
        {draft.file && (
          <Button
            size="sm"
            variant="plain"
            color="neutral"
            onClick={() => onChange(EMPTY_IMAGE_DRAFT)}
            disabled={disabled}
          >
            {t("profile.cancelImage")}
          </Button>
        )}
        {!draft.file && currentUrl && !draft.remove && (
          <Button
            size="sm"
            variant="soft"
            color="danger"
            startDecorator={<TrashIcon weight="fill" />}
            onClick={() => onChange({ file: null, remove: true })}
            disabled={disabled}
          >
            {t("profile.removeImage")}
          </Button>
        )}
        {draft.remove && (
          <Button
            size="sm"
            variant="plain"
            color="neutral"
            startDecorator={<ArrowCounterClockwiseIcon weight="bold" />}
            onClick={() => onChange(EMPTY_IMAGE_DRAFT)}
            disabled={disabled}
          >
            {t("profile.restoreImage")}
          </Button>
        )}
      </Stack>
    </Stack>
  );
};
