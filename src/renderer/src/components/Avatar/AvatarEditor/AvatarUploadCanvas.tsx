import { imageExtensions } from "@utils/jxl";
import type { AvatarUploadState } from "@components/Avatar/useAvatarUpload";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { FileUploader } from "@mateie/react-drag-drop-files";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import Cropper from "react-easy-crop";
import { useTranslation } from "react-i18next";

const CROP_BOX_SIZE = { xs: 180, sm: 220, md: 256 };

interface Props {
  upload: AvatarUploadState;
}

export const AvatarUploadCanvas = observer(({ upload }: Props) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const app = useAppStore();

  if (!app.account) return null;

  if (!upload.imageUrl)
    return (
      <FileUploader
        types={imageExtensions()}
        handleChange={upload.selectFile}
        required
        disabled={upload.saving}
      >
        <Stack
          alignItems="center"
          justifyContent="center"
          spacing={{ xs: 2, sm: 4, md: 6.25 }}
          direction="column"
          css={{ cursor: "pointer" }}
        >
          <UserAvatar user={app.account} size={256} />
          <Typography level="body-xs">
            {t("profile.avatar.upload.clickOrDrag")}
          </Typography>
        </Stack>
      </FileUploader>
    );

  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      position="relative"
      width={CROP_BOX_SIZE}
      height={CROP_BOX_SIZE}
      css={{
        pointerEvents: upload.saving ? "none" : "all",
        filter: upload.saving ? "blur(4px)" : "none"
      }}
    >
      <Cropper
        image={upload.imageUrl}
        crop={upload.crop}
        zoom={upload.zoom}
        rotation={upload.rotation}
        aspect={1}
        cropShape="round"
        showGrid={false}
        onCropChange={upload.setCrop}
        onZoomChange={upload.setZoom}
        onCropComplete={upload.onCropComplete}
        style={{
          containerStyle: {
            width: "100%",
            height: "100%",
            background: theme.colors.surface
          },
          cropAreaStyle: {
            border: `2px solid ${theme.colors.neutral}`
          }
        }}
      />
    </Stack>
  );
});
