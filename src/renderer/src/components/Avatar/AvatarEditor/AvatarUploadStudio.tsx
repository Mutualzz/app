import {
  AvatarEditorWorkspace,
  AvatarToolbarDivider
} from "@components/Avatar/AvatarEditor/AvatarEditorWorkspace";
import { AvatarUploadCanvas } from "@components/Avatar/AvatarEditor/AvatarUploadCanvas";
import {
  AVATAR_UPLOAD_MAX_ZOOM,
  AVATAR_UPLOAD_MIN_ZOOM,
  type AvatarUploadState,
  useAvatarUpload
} from "@components/Avatar/useAvatarUpload";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { Slider, Stack, Typography } from "@mutualzz/ui-web";
import { ArrowClockwiseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface UploadProps {
  upload: AvatarUploadState;
}

const AvatarUploadToolbar = observer(({ upload }: UploadProps) => {
  const { t } = useTranslation("settings");
  const disabled = !upload.imageUrl || upload.saving;

  return (
    <>
      <MagnifyingGlassIcon />
      <Slider
        min={AVATAR_UPLOAD_MIN_ZOOM}
        max={AVATAR_UPLOAD_MAX_ZOOM}
        step={0.01}
        value={upload.zoom}
        onChange={(_event, value) => upload.setZoom(value as number)}
        disabled={disabled}
        css={{ width: 180 }}
      />
      <AvatarToolbarDivider />
      <Tooltip content={t("profile.avatar.upload.rotate")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={disabled}
          onClick={upload.rotate}
          aria-label={t("profile.avatar.upload.rotate")}
        >
          <ArrowClockwiseIcon />
        </IconButton>
      </Tooltip>
    </>
  );
});

const AvatarUploadActions = observer(({ upload }: UploadProps) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");

  if (!upload.imageUrl) return null;

  return (
    <>
      {upload.errorMessage && (
        <Typography
          color="danger"
          variant="plain"
          level="body-sm"
          css={{ whiteSpace: "nowrap" }}
        >
          {upload.errorMessage}
        </Typography>
      )}
      <Button
        size="sm"
        color="neutral"
        variant="solid"
        disabled={upload.saving}
        onClick={upload.reset}
      >
        {t("profile.avatar.upload.reset")}
      </Button>
      <Button
        size="sm"
        color="neutral"
        variant="solid"
        loading={upload.saving}
        onClick={() => upload.save(true)}
      >
        {t("profile.avatar.upload.skip")}
      </Button>
      <Button
        size="sm"
        color="success"
        loading={upload.saving}
        disabled={!upload.croppedAreaPixels}
        onClick={() => upload.save(false)}
      >
        {tCommon("save")}
      </Button>
    </>
  );
});

export const AvatarUploadStudio = observer(() => {
  const { t } = useTranslation("settings");
  const upload = useAvatarUpload();

  return (
    <AvatarEditorWorkspace
      title={t("profile.methodUpload")}
      toolbar={<AvatarUploadToolbar upload={upload} />}
      actions={<AvatarUploadActions upload={upload} />}
    >
      <Stack
        width="100%"
        height="100%"
        alignItems="center"
        justifyContent="center"
        p={2}
        overflow="auto"
      >
        <AvatarUploadCanvas upload={upload} />
      </Stack>
    </AvatarEditorWorkspace>
  );
});
