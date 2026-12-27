import { imageExtensions } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { systemChannelFlags as systemChannelFlagBits } from "@mutualzz/bitfield";
import { useAppStore } from "@hooks/useStores";
import { FileUploader } from "@mateie/react-drag-drop-files";
import {
  type APISpace,
  DEFAULT_NOTIFICATION_LEVEL,
  type HttpException,
  NotificationLevel
} from "@mutualzz/types";
import { RadioCard } from "@components/RadioCard";
import {
  Button,
  Divider,
  Input,
  Option,
  Select,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { SpaceProfileField } from "./profile/SpaceProfileField";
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

const NO_SYSTEM_CHANNEL = "none";

export const SpaceOverviewSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();

  const [name, setName] = useState(space.name);
  const [systemChannelId, setSystemChannelId] = useState(space.systemChannelId);
  const [systemChannelFlags, setSystemChannelFlags] = useState(
    space.systemChannelFlags
  );
  const [defaultNotificationLevel, setDefaultNotificationLevel] = useState(
    space.defaultNotificationLevel
  );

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
    imageFile !== null ||
    removeIcon ||
    systemChannelId !== space.systemChannelId ||
    systemChannelFlags !== space.systemChannelFlags ||
    defaultNotificationLevel !== space.defaultNotificationLevel;

  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel
  );

  const isFlagOn = (flag: keyof typeof systemChannelFlagBits) =>
    (systemChannelFlags & systemChannelFlagBits[flag]) !== 0;

  const setFlag = (flag: keyof typeof systemChannelFlagBits, on: boolean) =>
    setSystemChannelFlags((current) =>
      on
        ? current | systemChannelFlagBits[flag]
        : current & ~systemChannelFlagBits[flag]
    );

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

      if (systemChannelId !== space.systemChannelId)
        formData.append("systemChannelId", systemChannelId ?? "");

      if (systemChannelFlags !== space.systemChannelFlags)
        formData.append("systemChannelFlags", String(systemChannelFlags));

      if (defaultNotificationLevel !== space.defaultNotificationLevel)
        formData.append(
          "defaultNotificationLevel",
          String(defaultNotificationLevel)
        );

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setName(updated.name);
      setSystemChannelId(updated.systemChannelId ?? null);
      setSystemChannelFlags(updated.systemChannelFlags ?? 0);
      setDefaultNotificationLevel(
        updated.defaultNotificationLevel ?? DEFAULT_NOTIFICATION_LEVEL
      );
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
    setSystemChannelId(space.systemChannelId);
    setSystemChannelFlags(space.systemChannelFlags);
    setDefaultNotificationLevel(space.defaultNotificationLevel);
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
            <FileUploader types={imageExtensions()} handleChange={onUpload}>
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

    <SpaceProfileField
      key="systemMessages"
      label={t("systemMessages.channel")}
      description={t("systemMessages.channelDescription")}
    >
      <Stack direction="column" spacing={2}>
        <Select
          color="neutral"
          value={systemChannelId ?? NO_SYSTEM_CHANNEL}
          disabled={saving}
          onValueChange={(value) =>
            setSystemChannelId(
              value === NO_SYSTEM_CHANNEL ? null : String(value)
            )
          }
        >
          <Option value={NO_SYSTEM_CHANNEL}>{t("systemMessages.none")}</Option>
          {textChannels.map((channel) => (
            <Option key={channel.id} value={channel.id}>
              <ChannelName
                prefix="#"
                name={channel.name}
                spaceId={channel.spaceId}
              />
            </Option>
          ))}
        </Select>
        <SettingsToggleRow
          title={t("systemMessages.joinMessages")}
          checked={!isFlagOn("SuppressJoinNotifications")}
          disabled={saving || !systemChannelId}
          onChange={(checked) => setFlag("SuppressJoinNotifications", !checked)}
        />
        <SettingsToggleRow
          title={t("systemMessages.waveButton")}
          description={t("systemMessages.waveButtonDescription")}
          checked={!isFlagOn("SuppressJoinNotificationReplies")}
          disabled={
            saving || !systemChannelId || isFlagOn("SuppressJoinNotifications")
          }
          onChange={(checked) =>
            setFlag("SuppressJoinNotificationReplies", !checked)
          }
        />
      </Stack>
    </SpaceProfileField>,

    <SpaceProfileField
      key="defaultNotifications"
      label={t("defaultNotifications.title")}
      description={t("defaultNotifications.description")}
    >
      <Stack
        direction="column"
        spacing={1.25}
        role="radiogroup"
        aria-label={t("defaultNotifications.title")}
      >
        <RadioCard
          selected={defaultNotificationLevel === NotificationLevel.All}
          disabled={saving}
          onSelect={() => setDefaultNotificationLevel(NotificationLevel.All)}
          title={t("defaultNotifications.all")}
        />
        <RadioCard
          selected={defaultNotificationLevel === NotificationLevel.Mentions}
          disabled={saving}
          onSelect={() =>
            setDefaultNotificationLevel(NotificationLevel.Mentions)
          }
          title={t("defaultNotifications.mentions")}
        />
      </Stack>
    </SpaceProfileField>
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
