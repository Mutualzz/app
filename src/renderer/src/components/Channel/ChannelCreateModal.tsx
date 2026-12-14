import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APIChannel,
  ChannelType,
  type HttpException
} from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import {
  Box,
  Checkbox,
  Divider,
  IconSlot,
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
import { useCallback, useRef, useState } from "react";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ChannelIcon } from "./ChannelIcon";
import { Button } from "@components/Button";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { IconButton } from "@components/IconButton";
import { cropImage } from "@utils/cropImage";
import {
  ArrowClockwiseIcon,
  ChatsTeardropIcon,
  HashIcon,
  MagnifyingGlassIcon,
  SpeakerSimpleHighIcon,
  UploadSimpleIcon
} from "@phosphor-icons/react";
import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";

interface Props {
  // Usually a category channel under which to create a new channel
  space: Space;
  parent?: Channel;
}

const TypeCard = styled("button")<{ selected: boolean }>(
  ({ theme, selected }) => ({
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(2.5),
    width: "100%",
    padding: theme.spacing(2.5),
    borderRadius: 10,
    border: `1px solid ${
      selected
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: selected
      ? formatColor(theme.colors.primary, { alpha: 14, format: "hexa" })
      : "transparent",
    color: theme.typography.colors.primary,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",

    "&:hover:not(:disabled)": {
      background: selected
        ? formatColor(theme.colors.primary, { alpha: 20, format: "hexa" })
        : formatColor(theme.colors.neutral, { alpha: 10, format: "hexa" })
    },

    "&:disabled": {
      cursor: "not-allowed",
      opacity: 0.6
    }
  })
);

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
  const [type, setType] = useState<ChannelType>(ChannelType.Text);

  const [errors, setErrors] = useState<Errors>({});
  const iconInputRef = useRef<HTMLInputElement>(null);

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
      if (
        newChannel.type !== ChannelType.Text &&
        newChannel.type !== ChannelType.Forum
      )
        return;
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
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setRoundedIcon(false);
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

  const typeOptions = [
    {
      type: ChannelType.Text,
      icon: <HashIcon weight="bold" />,
      label: t("channels.create.text"),
      description: t("channels.create.textDescription")
    },
    {
      type: ChannelType.Voice,
      icon: <SpeakerSimpleHighIcon weight="fill" />,
      label: t("channels.create.voice"),
      description: t("channels.create.voiceDescription")
    },
    {
      type: ChannelType.Forum,
      icon: <ChatsTeardropIcon weight="fill" />,
      label: t("channels.create.forum"),
      description: t("channels.create.forumDescription")
    }
  ];

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={3}
      width={520}
      maxWidth="90vw"
      maxHeight="85vh"
      overflow="auto"
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        if (event.target instanceof HTMLButtonElement) return;
        void handleCreate();
      }}
    >
      <Stack direction="column" spacing={0.5}>
        <Typography level="h5" fontWeight="bold">
          {t("channels.create.title")}
        </Typography>
        {parent?.name && (
          <Typography level="body-sm" textColor="muted">
            {t("channels.create.inCategory", { name: parent.name })}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <Typography level="body-sm" weight={500}>
          {t("channels.create.type")}
        </Typography>
        <Stack
          direction="column"
          spacing={1.25}
          role="radiogroup"
          aria-label={t("channels.create.type")}
        >
          {typeOptions.map((option) => (
            <TypeCard
              key={option.type}
              type="button"
              role="radio"
              aria-checked={type === option.type}
              selected={type === option.type}
              disabled={creating}
              onClick={() => setType(option.type)}
            >
              <IconSlot size={20}>{option.icon}</IconSlot>
              <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
                <Typography level="body-md" weight={600}>
                  {option.label}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {option.description}
                </Typography>
              </Stack>
              <Radio
                variant="outlined"
                color={type === option.type ? "primary" : "neutral"}
                checked={type === option.type}
                tabIndex={-1}
                aria-hidden
                readOnly
              />
            </TypeCard>
          ))}
        </Stack>
        {errors.type && (
          <Typography level="body-sm" color="danger">
            {errors.type}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <Typography level="body-sm" weight={500}>
          {t("channels.create.name")}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <IconSlot size={18} css={{ opacity: 0.7 }}>
            <ChannelIcon type={type} />
          </IconSlot>
          <Box flex={1} minWidth={0}>
            <MarkdownInput
              singleLine
              labelFormatting
              mentions={false}
              gifPicker={false}
              stickerPicker={false}
              timestampPicker={false}
              autoFocus
              value={name}
              onChange={handleName}
              placeholder={t("channels.create.namePlaceholder")}
            />
          </Box>
        </Stack>
        {errors.name && (
          <Typography level="body-sm" color="danger">
            {errors.name}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
            <Typography level="body-sm" weight={500}>
              {t("channels.create.icon")}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {t("channels.create.iconHint")}
            </Typography>
          </Stack>
          {imageFile ? (
            <Button
              size="sm"
              color="danger"
              variant="soft"
              onClick={onClear}
              disabled={creating}
            >
              {t("channels.removeIcon")}
            </Button>
          ) : (
            <>
              <input
                ref={iconInputRef}
                type="file"
                accept="image/png,image/gif,image/webp,image/jpeg"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void onUpload(file);
                  event.target.value = "";
                }}
              />
              <Button
                size="sm"
                color="neutral"
                variant="soft"
                startDecorator={<UploadSimpleIcon weight="bold" />}
                disabled={creating}
                onClick={() => iconInputRef.current?.click()}
              >
                {t("channels.create.upload")}
              </Button>
            </>
          )}
        </Stack>
        {imageFile && (
          <Stack direction="column" alignItems="center" spacing={2}>
            <Stack
              alignItems="center"
              justifyContent="center"
              position="relative"
              width={200}
              height={200}
              borderRadius={8}
              overflow="hidden"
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
              spacing={2.5}
            >
              <Stack
                flex={1}
                minWidth={0}
                spacing={2}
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
              <Tooltip content={t("channels.create.rotate")}>
                <IconButton
                  onClick={() => setRotation((previous) => previous + 90)}
                  aria-label={t("channels.create.rotate")}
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
        )}
      </Stack>

      <Stack direction="row" spacing={1.25}>
        <Button
          color="neutral"
          onClick={() => closeModal()}
          disabled={creating}
          expand
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          loading={creating}
          disabled={name.trim().length === 0}
          onClick={() => handleCreate()}
          expand
        >
          {t("channels.create.submit")}
        </Button>
      </Stack>
    </Paper>
  );
});
