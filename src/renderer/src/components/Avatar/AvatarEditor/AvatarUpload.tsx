import { AnimatedPaper } from "@components/Animated/AnimatedPaper";
import { AvatarUploadCanvas } from "@components/Avatar/AvatarEditor/AvatarUploadCanvas";
import {
  AVATAR_UPLOAD_MAX_ZOOM,
  AVATAR_UPLOAD_MIN_ZOOM,
  useAvatarUpload
} from "@components/Avatar/useAvatarUpload";
import { IconButton } from "@components/IconButton";
import { useModal } from "@contexts/Modal.context";
import {
  Button,
  ButtonGroup,
  Slider,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { ArrowClockwiseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AvatarUpload = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { closeModal, closeAllModals } = useModal();
  const upload = useAvatarUpload(closeAllModals);

  const onCancel = () => {
    upload.reset();
    closeModal();
  };

  return (
    <AnimatedPaper
      elevation={4}
      borderRadius={40}
      minWidth={{ xs: "90vw", sm: 340, md: 420, lg: 500 }}
      maxWidth={500}
      direction="column"
      minHeight={300}
      initial={{ scale: 0.95 }}
      animate={{ scale: 1 }}
    >
      <Stack
        width="100%"
        height="100%"
        position="relative"
        direction="column"
        px={{ xs: "1rem", sm: "2rem" }}
        py={{ xs: "1.5rem", sm: "2.5rem", md: "3rem" }}
        alignItems="center"
        justifyContent="center"
        minHeight={0}
        overflow="auto"
      >
        <AvatarUploadCanvas upload={upload} />
        {upload.imageUrl && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 1, sm: 2.5, md: 3.75 }}
            width={{ xs: 180, sm: 220, md: 256 }}
            mt={{ xs: 1, sm: 2, md: 2.5 }}
          >
            <MagnifyingGlassIcon />
            <Slider
              min={AVATAR_UPLOAD_MIN_ZOOM}
              max={AVATAR_UPLOAD_MAX_ZOOM}
              step={0.01}
              value={upload.zoom}
              onChange={(_event, value) => upload.setZoom(value as number)}
              disabled={upload.saving}
              css={{ flex: 1 }}
            />
            <IconButton
              onClick={upload.rotate}
              variant="plain"
              size="sm"
              disabled={upload.saving}
            >
              <ArrowClockwiseIcon />
            </IconButton>
          </Stack>
        )}
        {upload.errorMessage && (
          <Typography color="danger" variant="plain" mt="2rem">
            {upload.errorMessage}
          </Typography>
        )}
      </Stack>
      <Stack
        pb={{ xs: "1rem", sm: "2rem" }}
        px={{ xs: "1rem", sm: "2rem" }}
        direction="row"
        justifyContent="space-between"
        flexShrink={0}
      >
        {upload.imageUrl && upload.croppedAreaPixels && (
          <ButtonGroup spacing={{ xs: 2, sm: 5 }}>
            <Button
              onClick={() => upload.save(false)}
              color="success"
              loading={upload.saving}
            >
              {tCommon("save")}
            </Button>
            <Button
              onClick={() => upload.save(true)}
              loading={upload.saving}
              color="neutral"
              variant="outlined"
            >
              {t("profile.avatar.upload.skip")}
            </Button>
          </ButtonGroup>
        )}
        <ButtonGroup color="danger" spacing={{ xs: 2, sm: 5 }}>
          <Button disabled={upload.saving} onClick={onCancel}>
            {tCommon("cancel")}
          </Button>
          {upload.imageUrl && (
            <Button disabled={upload.saving} onClick={upload.reset}>
              {t("profile.avatar.upload.reset")}
            </Button>
          )}
        </ButtonGroup>
      </Stack>
    </AnimatedPaper>
  );
});
