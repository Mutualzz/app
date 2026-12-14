import { isSafetyFilterError } from "@utils/safetyFilter";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppStore } from "@hooks/useStores";
import { FileUploader } from "@mateie/react-drag-drop-files";
import type { APISpace, HttpException } from "@mutualzz/types";
import {
  Button,
  Divider,
  Input,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { SpaceProfileField } from "./profile/SpaceProfileField";
import { SpaceLanguageField } from "./profile/SpaceLanguageField";
import { IconButton } from "@components/IconButton";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ChangeEvent, Fragment, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import Cropper, { type Area, type Point } from "react-easy-crop";
import {
  ArrowClockwiseIcon,
  CameraIcon,
  MagnifyingGlassIcon,
  TrashIcon
} from "@phosphor-icons/react";

interface Props {
  space: Space;
}

export const SpaceOverviewSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();

  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description ?? "");
  const [locale, setLocale] = useState(space.locale);

  const [imageFile, setImageFile] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [croppedAreaPixels, setCroppedAreaPixels] =
    useState<Partial<Area> | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [removeIcon, setRemoveIcon] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const hasChanges =
    name.trim() !== space.name ||
    (description ?? "") !== (space.description ?? "") ||
    imageFile !== null ||
    removeIcon ||
    locale !== space.locale;

  const onClearImage = () => {
    setImageFile(null);
    setOriginalFile(null);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const { mutate: saveOverview, isPending: saving } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("description", description);

      if (removeIcon) {
        formData.append("icon", "");
      } else if (originalFile) {
        formData.append("icon", originalFile);
        const shouldCrop =
          (crop.x !== 0 || crop.y !== 0 || zoom !== 1 || rotation !== 0) &&
          !!croppedAreaPixels;
        if (shouldCrop)
          formData.append("crop", JSON.stringify(croppedAreaPixels));
      }

      if (locale !== space.locale) formData.append("locale", locale ?? "");

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setName(updated.name);
      setDescription(updated.description ?? "");
      setLocale(updated.locale ?? null);
      onClearImage();
      setRemoveIcon(false);
      setError(null);
      toast.success(t("profile.updatedSuccess"));
    },
    onError: (err: HttpException) => {
      if (isSafetyFilterError(err)) return;
      const msg =
        err.errors?.[0].message ?? err.message ?? t("profile.genericError");
      setError(msg);
      toast.error(msg);
    }
  });

  const { mutate: updateNsfw, isPending: updatingNsfw } = useMutation({
    mutationKey: ["update-space-nsfw", space.id],
    mutationFn: (nsfw: boolean) =>
      app.rest.patch<APISpace, { nsfw: boolean }>(`/spaces/${space.id}`, {
        nsfw
      }),
    onSuccess: (updated) => space.update(updated),
    onError: (err: HttpException) =>
      toast.error(err.message ?? t("profile.genericError"))
  });

  const canMarkNsfw = space.nsfw || !!app.settings?.nsfwEnabled;

  const resetOverview = () => {
    setName(space.name);
    setDescription(space.description ?? "");
    setLocale(space.locale);
    onClearImage();
    setRemoveIcon(false);
    setError(null);
  };

  useSettingsDraft({
    dirty: hasChanges,
    saving,
    canSave: name.trim() !== "",
    onSave: saveOverview,
    onReset: resetOverview
  });

  const onUpload = (file: File | File[]) => {
    const fileToUse = Array.isArray(file) ? file[0] : file;
    const reader = new FileReader();
    reader.onload = () => {
      setImageFile(reader.result as string);
      setOriginalFile(fileToUse);
    };
    reader.readAsDataURL(fileToUse);
    setRemoveIcon(false);
    setError(null);
  };

  const onCropComplete = useCallback((_: any, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleName = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setName(e.target.value);
  };

  const sections = [
    <SpaceProfileField
      key="name"
      label={
        <>
          {t("profile.name")}{" "}
          <Typography variant="plain" color="danger">
            *
          </Typography>
        </>
      }
    >
      <Input
        type="text"
        fullWidth
        value={name}
        autoComplete="off"
        onChange={handleName}
        disabled={saving}
      />
    </SpaceProfileField>,

    <SpaceProfileField key="icon" label={t("profile.spaceIcon")}>
      <Stack direction="row" alignItems="flex-start" spacing={3}>
        <Stack direction="column" alignItems="center" spacing={1.5}>
          {imageFile ? (
            <>
              <Stack
                position="relative"
                width={128}
                height={128}
                css={{
                  pointerEvents: saving ? "none" : "all",
                  filter: saving ? "blur(4px)" : "none"
                }}
              >
                <Cropper
                  image={imageFile}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                  style={{
                    containerStyle: {
                      width: "100%",
                      height: "100%",
                      background: theme.colors.surface,
                      borderRadius: "50%",
                      overflow: "hidden"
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
                spacing={1.5}
                width={128}
              >
                <MagnifyingGlassIcon size={14} />
                <Slider
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(_, v) => setZoom(v as number)}
                  disabled={saving}
                  css={{ flex: 1 }}
                />
                <IconButton
                  onClick={() => setRotation((r) => r + 90)}
                  variant="plain"
                  size="sm"
                  disabled={saving}
                >
                  <ArrowClockwiseIcon />
                </IconButton>
              </Stack>
              <Button
                size="sm"
                variant="plain"
                color="danger"
                onClick={onClearImage}
                disabled={saving}
              >
                {tCommon("cancel")}
              </Button>
            </>
          ) : (
            <FileUploader
              types={["png", "gif", "webp", "jpeg", "jpg"]}
              handleChange={onUpload}
            >
              <Stack
                position="relative"
                css={{ cursor: "pointer" }}
                alignItems="center"
                justifyContent="center"
              >
                <SpaceIcon
                  space={removeIcon ? null : space}
                  size={80}
                  css={{
                    opacity: 0.6,
                    filter: "brightness(0.7)"
                  }}
                />
                <Stack
                  position="absolute"
                  alignItems="center"
                  justifyContent="center"
                  direction="column"
                  spacing={0.5}
                >
                  <CameraIcon weight="fill" size={18} />
                  <Typography fontSize="xx-small" fontWeight="bold">
                    {tSettings("account.change")}
                  </Typography>
                </Stack>
              </Stack>
            </FileUploader>
          )}
        </Stack>

        {!imageFile && space.icon && !removeIcon && (
          <Button
            size="sm"
            variant="soft"
            color="danger"
            startDecorator={<TrashIcon weight="fill" />}
            onClick={() => setRemoveIcon(true)}
            disabled={saving}
          >
            {t("channels.removeIcon")}
          </Button>
        )}

        {removeIcon && (
          <Button
            size="sm"
            variant="plain"
            onClick={() => setRemoveIcon(false)}
            disabled={saving}
          >
            {t("channels.restoreIcon")}
          </Button>
        )}
      </Stack>
    </SpaceProfileField>,

    <SpaceProfileField key="description" label={t("profile.description")}>
      <MarkdownInput
        value={description}
        onChange={(val) => setDescription(val)}
        disabled={saving}
        placeholder={t("profile.descriptionPlaceholder")}
        emoticons={false}
        emojiPicker={false}
        gifPicker={false}
        timestampPicker={false}
        stickerPicker={false}
        mentions={false}
        css={{
          minHeight: 80,
          padding: theme.spacing(1),
          borderRadius: 8,
          alignItems: "flex-start"
        }}
      />
    </SpaceProfileField>,

    <SpaceLanguageField
      key="language"
      locale={locale}
      onChange={setLocale}
      disabled={saving}
    />
  ];

  return (
    <Stack direction="column" spacing={4} maxWidth={640}>
      {error && (
        <Typography variant="plain" color="danger" level="body-sm">
          {error}
        </Typography>
      )}
      {sections.map((section, index) => (
        <Fragment key={section.key}>
          {index > 0 && <Divider lineColor="muted" css={{ opacity: 0.25 }} />}
          {section}
        </Fragment>
      ))}
      <Divider lineColor="muted" css={{ opacity: 0.25 }} />
      <SettingsToggleRow
        title={t("nsfwSetting.spaceTitle")}
        description={
          space.nsfwLockedByStaff
            ? t("nsfwSetting.lockedByStaff")
            : canMarkNsfw
              ? t("nsfwSetting.spaceDescription")
              : t("nsfwSetting.needsNsfw")
        }
        checked={space.nsfw}
        disabled={updatingNsfw || !canMarkNsfw || space.nsfwLockedByStaff}
        onChange={(checked) => updateNsfw(checked)}
      />
    </Stack>
  );
});
