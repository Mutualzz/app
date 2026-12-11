import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APIChannel,
  ChannelType,
  type HttpException
} from "@mutualzz/types";
import {
  ButtonGroup,
  Checkbox,
  Divider,
  Radio,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ChannelIcon } from "./ChannelIcon";
import { Button } from "@components/Button";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { FileUploader } from "@mateie/react-drag-drop-files";
import { IconButton } from "@components/IconButton";
import { cropImage } from "@utils/cropImage";
import {
  ArrowClockwiseIcon,
  CameraIcon,
  HashIcon,
  MagnifyingGlassIcon,
  SpeakerSimpleHighIcon
} from "@phosphor-icons/react";
import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";

interface Props {
  // Usually a category channel under which to create a new channel
  space: Space;
  parent?: Channel;
}

interface Errors {
  name?: string;
  type?: string;
}

export const ChannelCreateModal = observer(({ space, parent }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { closeModal } = useModal();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const [name, setName] = useState("");
  const [type, setType] = useState<ChannelType>(0);

  const [errors, setErrors] = useState<Errors>({});

  const [imageFile, setImageFile] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [croppedAreaPixels, setCroppedAreaPixels] =
    useState<Partial<Area> | null>(null);

  const [crop, setCrop] = useState<Point>({
    x: 0,
    y: 0
  });

  const [roundedIcon, setRoundedIcon] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const { mutate: createChannel, isPending: creating } = useMutation({
    mutationKey: ["create-channel", space.id, parent?.id, name, type],
    mutationFn: async (data: FormData) => {
      return app.rest.postFormData<APIChannel>("channels", data);
    },
    onSuccess: (newChannel) => {
      if (!newChannel.spaceId) return;
      closeModal();
      if (newChannel.type !== ChannelType.Text) return;
      navigate({
        to: "/spaces/$spaceId/$channelId",
        params: {
          spaceId: newChannel.spaceId,
          channelId: newChannel.id
        },
        replace: true
      });
    },
    onError: (err: HttpException) => {
      err.errors.forEach((error) => {
        setErrors((prev) => ({
          ...prev,
          [error.path]: error.message
        }));
      });
    }
  });

  const onUpload = async (file: File | File[]) => {
    const fileToUse = Array.isArray(file) ? file[0] : file;
    const url = URL.createObjectURL(fileToUse);
    if (imageFile) URL.revokeObjectURL(imageFile);
    setImageFile(url);
    setOriginalFile(fileToUse);
    setErrors({});
  };

  const onClear = () => {
    if (imageFile) URL.revokeObjectURL(imageFile);
    setImageFile(null);
    setOriginalFile(null);
    setErrors({});
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setType(ChannelType.Text);
    setRoundedIcon(false);
    setName("");
  };

  const onCropComplete = useCallback((_: any, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleName = (value: string) => {
    setErrors({});
    setName(value);
  };

  const handleCreate = async () => {
    if (name.trim() === "") {
      setErrors({ name: t("channels.nameEmpty") });
      return;
    }

    let iconFile: File | null = originalFile;

    if (originalFile && imageFile && croppedAreaPixels) {
      iconFile = await cropImage(
        imageFile,
        originalFile,
        croppedAreaPixels as Area,
        rotation
      );
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("type", type.toString());
    if (parent) formData.append("parentId", parent.id);
    if (iconFile) {
      formData.append("icon", iconFile);
      if (iconFile.type === "image/gif") {
        formData.append("crop", JSON.stringify(croppedAreaPixels));
      }
    }
    if (space.id) formData.append("spaceId", space.id);
    if (roundedIcon) formData.append("rounded", "true");

    createChannel(formData);
  };

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={8}
      minWidth={{ xs: "90vw", sm: 150, md: 200, lg: 500 }}
      maxWidth={600}
      direction="column"
      minHeight={400}
      justifyContent="space-between"
      width="100%"
      onKeyDown={(e) => e.key === "Enter" && handleCreate()}
      px={5}
    >
      <Stack
        width="100%"
        flex={1}
        position="relative"
        direction="column"
        alignItems="center"
        justifyContent="center"
        mt={2.5}
      >
        {imageFile ? (
          <>
            <Stack
              alignItems="center"
              justifyContent="center"
              position="relative"
              width={{ xs: 180, sm: 220, md: 256 }}
              height={{ xs: 180, sm: 220, md: 256 }}
              css={{
                pointerEvents: creating ? "none" : "all",
                filter: creating ? "blur(4px)" : "none"
              }}
            >
              <Cropper
                image={imageFile}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={1}
                cropShape={roundedIcon ? "round" : "rect"}
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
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
            <Stack
              direction="row"
              alignItems="center"
              width="100%"
              mt={{ xs: 1, sm: 2, md: 2.5 }}
              spacing={2.5}
            >
              <Stack
                width="100%"
                spacing={3.75}
                alignItems="center"
                direction="row"
              >
                <MagnifyingGlassIcon />
                <Slider
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(_, value) => setZoom(value as number)}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(value) => `${value.toFixed(2)}x`}
                  disabled={creating}
                />
              </Stack>
              <Divider orientation="vertical" />
              <Stack spacing={5} direction="row" alignItems="center">
                <Tooltip content={t("channels.create.rotate")}>
                  <IconButton
                    onClick={() => setRotation((prev) => prev + 90)}
                    color={theme.typography.colors.primary}
                    variant="plain"
                    size="sm"
                    disabled={creating}
                  >
                    <ArrowClockwiseIcon />
                  </IconButton>
                </Tooltip>
                <Checkbox
                  checked={roundedIcon}
                  onChange={() => setRoundedIcon(!roundedIcon)}
                  disabled={creating}
                  label={t("channels.create.rounded")}
                />
              </Stack>
            </Stack>
          </>
        ) : (
          <FileUploader
            types={["png", "gif", "webp", "jpeg", "jpg"]}
            handleChange={onUpload}
          >
            <Stack
              alignItems="center"
              justifyContent="center"
              direction="column"
              css={{
                cursor: "pointer"
              }}
              borderRadius="50%"
              width={72}
              height={72}
              border={`1px dashed ${theme.colors.neutral}`}
              spacing={1.25}
            >
              <CameraIcon weight="fill" size={16} />
              <Typography fontWeight="bold" fontSize="x-small">
                {t("channels.create.upload")}
              </Typography>
            </Stack>
          </FileUploader>
        )}
      </Stack>
      <Stack direction="column" my="auto" spacing={3}>
        <Stack direction="column" spacing={1.25}>
          <Typography>{t("channels.create.name")}</Typography>
          <MarkdownInput
            singleLine
            labelFormatting
            mentions={false}
            gifPicker={false}
            stickerPicker={false}
            timestampPicker={false}
            startContent={<ChannelIcon type={type} color="gray" />}
            autoFocus
            value={name}
            onChange={handleName}
            placeholder={t("channels.create.namePlaceholder")}
          />
          {errors.name && (
            <Typography variant="plain" color="danger">
              {errors.name}
            </Typography>
          )}
        </Stack>
        <Paper
          p={2}
          variant="outlined"
          borderRadius={6}
          direction="column"
          color="neutral"
        >
          <Typography ml={0.5} mb={1}>
            {t("channels.create.type")}
          </Typography>
          <ButtonGroup
            variant="plain"
            value={type}
            onChange={(value) => setType(value)}
            orientation="vertical"
            color="neutral"
            spacing={5}
            toggleable
            exclusive
            horizontalAlign="left"
          >
            <Button expand value={0}>
              <Stack direction="row" textAlign="left" spacing={2}>
                <Radio
                  variant="outlined"
                  color="neutral"
                  checked={type === 0}
                />
                <Stack direction="row" alignItems="center" spacing={2}>
                  <HashIcon />
                  <Stack direction="column" spacing={1}>
                    <Typography>{t("channels.create.text")}</Typography>
                    <Typography level="body-xs" textColor="secondary">
                      {t("channels.create.textDescription")}
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Button>
            <Button expand value={1}>
              <Stack direction="row" textAlign="left" spacing={2}>
                <Radio
                  variant="outlined"
                  color="neutral"
                  checked={type === 1}
                />
                <Stack direction="row" alignItems="center" spacing={2}>
                  <SpeakerSimpleHighIcon weight="fill" />
                  <Stack direction="column" spacing={1}>
                    <Typography display="flex" spacing={1} alignItems="center">
                      {t("channels.create.voice")}
                    </Typography>
                    <Typography level="body-xs" textColor="secondary">
                      {t("channels.create.voiceDescription")}
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Button>
          </ButtonGroup>
          {errors.type && (
            <Typography variant="plain" mt={2.5} color="danger">
              {errors.type}
            </Typography>
          )}
        </Paper>
      </Stack>
      <Stack width="100%" mx="auto" mb={5} mt={2.5} spacing={1.25}>
        <Button
          color="neutral"
          variant="soft"
          onClick={() => closeModal()}
          disabled={creating}
          expand
        >
          {tCommon("cancel")}
        </Button>
        {imageFile && (
          <Button
            color="danger"
            variant="soft"
            onClick={onClear}
            disabled={creating}
            expand
          >
            {t("channels.create.clear")}
          </Button>
        )}
        <Button
          disabled={creating || name.length === 0}
          onClick={() => handleCreate()}
          expand
        >
          {t("channels.create.submit")}
        </Button>
      </Stack>
    </Paper>
  );
});
