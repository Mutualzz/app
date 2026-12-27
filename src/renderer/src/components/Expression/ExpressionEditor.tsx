import { isCroppedByServer } from "@utils/jxl";
import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { useCallback, useEffect, useState } from "react";
import { Slider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { APIExpression } from "@mutualzz/types";
import { ExpressionType, type HttpException } from "@mutualzz/types";
import { Button } from "@components/Button";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { useMutation } from "@tanstack/react-query";
import { Paper } from "@components/Paper";
import { InputWithLabel } from "@components/InputWithLabel";
import { IconButton } from "@components/IconButton";
import { cropImage } from "@utils/cropImage";
import {
  sanitizeEmojiName,
  sanitizeEmojiNameInput,
  sanitizeStickerName,
  sanitizeStickerNameInput
} from "@mutualzz/validators";
import {
  ArrowClockwiseIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  XIcon
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  expression: APIExpression;
  file: File;
}

interface Errors {
  name?: string;
}

export const ExpressionEditor = observer(({ expression, file }: Props) => {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const { closeModal } = useModal();

  const isSticker = expression.type === ExpressionType.Sticker;

  const sanitizeName = (value: string) => {
    const sanitized = isSticker
      ? sanitizeStickerNameInput(value)
      : sanitizeEmojiNameInput(value);
    return sanitized.slice(0, 32);
  };

  const finalizeName = (value: string) =>
    isSticker ? sanitizeStickerName(value) : sanitizeEmojiName(value);

  const [name, setName] = useState(() =>
    finalizeName(sanitizeName(expression.name))
  );

  const [crop, setCrop] = useState<Point>({
    x: 0,
    y: 0
  });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // TODO: add error handling here, and start using toasts
  const [errors, setErrors] = useState<Errors>({});

  const [croppedAreaPixels, setCroppedAreaPixels] =
    useState<Partial<Area> | null>(null);

  const [final, setFinal] = useState<string | undefined>();

  const [imageDimensions, setImageDimensions] = useState({
    width: 0,
    height: 0
  });

  useEffect(() => {
    if (!final) return;

    const img = new Image();
    img.onload = () =>
      setImageDimensions({
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    img.src = final;
  }, [final]);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setFinal(url);

    // revoke on unmounting to avoid memory leaks
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const { mutate: createExpression, isPending: creating } = useMutation({
    mutationKey: [
      "create-expression",
      expression.authorId,
      name,
      expression.type
    ],
    mutationFn: async (data: FormData) => {
      return app.rest.putFormData("/expressions", data);
    },
    onSuccess: () => {
      setErrors({});
      closeModal();
    },
    onError: (err: HttpException) => {
      err.errors?.forEach((error) => {
        setErrors((prev) => ({
          ...prev,
          [error.path]: error.message
        }));
      });
    }
  });

  const handleUpload = async () => {
    if (!file || !final || !croppedAreaPixels) return;

    const finalName = finalizeName(name);

    if (finalName === "") {
      setErrors({
        name: tSettings("expressions.nameEmpty")
      });
      return;
    }

    let expressionFile: File | null = file;

    if (file && final && croppedAreaPixels) {
      expressionFile = await cropImage(
        final,
        file,
        croppedAreaPixels as Area,
        rotation
      );
    }

    const formData = new FormData();
    formData.append("expression", expressionFile);
    formData.append("name", finalName);
    formData.append("type", expression.type.toString());
    if (expression.spaceId) formData.append("spaceId", expression.spaceId);
    if (isCroppedByServer(expressionFile))
      formData.append("crop", JSON.stringify(croppedAreaPixels));

    createExpression(formData);
  };

  const getPreviewStyle = (size: number) => {
    if (!croppedAreaPixels || !final || !imageDimensions.width) return {};

    const { x, y, width, height } = croppedAreaPixels as Area;
    const scaleX = size / width;
    const scaleY = size / height;

    return {
      width: size,
      height: size,
      backgroundImage: `url(${final})`,
      backgroundSize: `${imageDimensions.width * scaleX}px ${imageDimensions.height * scaleY}px`,
      backgroundPosition: `-${x * scaleX}px -${y * scaleY}px`,
      backgroundRepeat: "no-repeat"
    };
  };

  const onCropComplete = useCallback((_: any, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={8}
      minWidth={{ xs: "90vw", sm: 150, md: 200, lg: 800 }}
      minHeight={400}
      justifyContent="space-between"
      width="100%"
      px={5}
      py={2.5}
      direction="row"
      spacing={2.5}
    >
      <Stack
        width="100%"
        flex={1}
        position="relative"
        direction="column"
        alignItems="center"
        justifyContent="center"
      >
        <Stack
          alignItems="center"
          justifyContent="center"
          position="relative"
          width={{ xs: 64, sm: 128, md: 512 }}
          height={{ xs: 64, sm: 128, md: 512 }}
          css={{
            pointerEvents: creating ? "none" : "all",
            filter: creating ? "blur(4px)" : "none"
          }}
        >
          <Cropper
            image={final}
            crop={crop}
            zoom={zoom}
            maxZoom={5}
            minZoom={0.5}
            aspect={1}
            zoomSpeed={0.1}
            cropShape="rect"
            cropSize={{ width: 256, height: 256 }}
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            rotation={rotation}
            style={{
              containerStyle: {
                width: "100%",
                height: "100%",
                backgroundImage: `
                                    linear-gradient(45deg, ${theme.colors.surface} 25%, transparent 25%),
                                    linear-gradient(-45deg, ${theme.colors.surface} 25%, transparent 25%),
                                    linear-gradient(45deg, transparent 75%, ${theme.colors.surface} 75%),
                                    linear-gradient(-45deg, transparent 75%, ${theme.colors.surface} 75%)
                                `,
                backgroundSize: "16px 16px",
                backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                backgroundColor: "#333"
              },
              cropAreaStyle: {
                border: `2px solid ${theme.colors.neutral}`
              }
            }}
          />
        </Stack>
        <Stack
          mt={1.25}
          justifyContent="center"
          alignItems="center"
          spacing={5}
          width="75%"
        >
          <Stack spacing={0.5}>
            <IconButton>
              <ArrowClockwiseIcon
                onClick={() => setRotation((x) => (x === 360 ? 0 : x + 90))}
              />
            </IconButton>
          </Stack>
          <Stack flex={1} direction="row" alignItems="center" spacing={3.75}>
            <IconButton onClick={() => zoom > 0.5 && setZoom(zoom - 0.1)}>
              <MagnifyingGlassMinusIcon />
            </IconButton>
            <Slider
              valueLabelDisplay="auto"
              valueLabelFormat={(label) => `${label.toFixed(2)}x`}
              value={zoom}
              onChange={(_, newZoom) => {
                if (!Array.isArray(newZoom)) setZoom(newZoom);
              }}
              min={0.5}
              max={5}
              step={0.1}
            />
            <IconButton onClick={() => zoom < 5 && setZoom(zoom + 0.1)}>
              <MagnifyingGlassPlusIcon />
            </IconButton>
          </Stack>
        </Stack>
      </Stack>

      <Stack direction="column" justifyContent="space-between">
        <Stack
          direction="column"
          justifyContent="center"
          alignItems="center"
          spacing={0.75}
        >
          <Typography>{tSettings("profile.preview")}</Typography>
          <div
            css={{
              ...getPreviewStyle(64)
            }}
          />
        </Stack>
        <InputWithLabel
          name="name"
          type="text"
          label={
            isSticker
              ? tSettings("expressions.stickerName")
              : tSettings("expressions.expressionName")
          }
          placeholder={
            isSticker
              ? tSettings("expressions.stickerNamePlaceholder")
              : tSettings("expressions.expressionNamePlaceholder")
          }
          value={name}
          apiError={errors.name}
          onChange={(e) => setName(sanitizeName(e.target.value))}
          endDecorator={
            name.trim().length > 0 && (
              <IconButton
                onClick={() => setName("")}
                variant="outlined"
                size={8}
              >
                <XIcon />
              </IconButton>
            )
          }
        />

        <Stack direction="row" spacing={1.25}>
          <Button
            fullWidth
            disabled={creating}
            onClick={handleUpload}
            color="primary"
          >
            {t("finish")}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
});
