import { isAnimatedUpload, jxlAccept } from "@utils/jxl";
import { ListSectionHeader } from "@components/ListSection";
import {
  ProfileInspectorField,
  ProfileInspectorGroup
} from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import {
  DEFAULT_WALLPAPER_DARK,
  DEFAULT_WALLPAPER_LIGHT,
  type ThemeWallpaper
} from "@mutualzz/ui-core";
import { Button, Slider, Stack, Typography } from "@mutualzz/ui-web";
import { Theme } from "@stores/objects/Theme";
import { observer } from "mobx-react-lite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface WallpaperSlider {
  key: keyof ThemeWallpaper;
  max: number;
  unit: "%" | "px";
}

const imageSliders: WallpaperSlider[] = [
  { key: "brightness", max: 200, unit: "%" },
  { key: "saturation", max: 200, unit: "%" },
  { key: "overlay", max: 100, unit: "%" },
  { key: "blur", max: 40, unit: "px" }
];

const surfaceSliders: WallpaperSlider[] = [
  { key: "chrome", max: 100, unit: "%" },
  { key: "content", max: 100, unit: "%" },
  { key: "card", max: 100, unit: "%" },
  { key: "popout", max: 100, unit: "%" },
  { key: "composer", max: 100, unit: "%" }
];

export const ThemeCreatorWallpaper = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const {
    values,
    pendingBackgroundPreviewUrl,
    setPendingBackgroundFile,
    setPendingBackgroundVideo,
    setPendingBackgroundVideoLoading,
    markClearBackgroundImage,
    clearBackgroundImage,
    setWallpaperValue,
    resetWallpaperValue
  } = app.themeCreator;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [surfacesOpen, setSurfacesOpen] = useState(false);

  const existingUrl =
    !clearBackgroundImage && !pendingBackgroundPreviewUrl
      ? Theme.resolveBackgroundImageUrl(values)
      : null;
  const previewUrl = pendingBackgroundPreviewUrl || existingUrl;
  const wallpaperDefaults =
    values.type === "light" ? DEFAULT_WALLPAPER_LIGHT : DEFAULT_WALLPAPER_DARK;

  const renderSlider = ({ key, max, unit }: WallpaperSlider) => {
    const storedValue = values.wallpaper?.[key];
    const currentValue = storedValue ?? wallpaperDefaults[key];

    return (
      <ProfileInspectorField
        key={key}
        label={t(`themeCreator.wallpaper.${key}`)}
        hint={t(`themeCreator.wallpaper.${key}Description`)}
        value={`${currentValue}${unit}`}
        onReset={
          storedValue != null ? () => resetWallpaperValue(key) : undefined
        }
      >
        <Slider
          min={0}
          max={max}
          step={1}
          value={currentValue}
          onChange={(_, sliderValue) =>
            setWallpaperValue(key, sliderValue as number)
          }
        />
      </ProfileInspectorField>
    );
  };

  return (
    <Stack direction="column" spacing={4}>
      <ProfileInspectorField
        label={t("themeCreator.colors.backgroundImage")}
        hint={t("themeCreator.colors.backgroundImageDescription")}
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt=""
            css={{
              width: "100%",
              maxHeight: 120,
              objectFit: "cover",
              borderRadius: 8
            }}
          />
        )}
        <Stack direction="row" spacing={1}>
          <Button
            size="sm"
            variant="soft"
            onClick={() => fileInputRef.current?.click()}
          >
            {t("themeCreator.colors.chooseBackgroundImage")}
          </Button>
          {(previewUrl || values.backgroundImage) && (
            <Button
              size="sm"
              variant="plain"
              color="danger"
              onClick={() => markClearBackgroundImage()}
            >
              {t("themeCreator.colors.removeBackgroundImage")}
            </Button>
          )}
        </Stack>
        <input
          ref={fileInputRef}
          type="file"
          accept={`image/png,image/jpeg,image/webp,image/gif${jxlAccept()}`}
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0] ?? null;
            setPendingBackgroundFile(file);
            event.target.value = "";
            if (!file || !(await isAnimatedUpload(file))) return;
            const body = new FormData();
            body.append("backgroundImage", file);
            setPendingBackgroundVideoLoading(file, true);
            app.rest
              .postFormDataBlob("/@me/themes/background-preview", body)
              .then((video) => setPendingBackgroundVideo(file, video))
              .catch(() => undefined)
              .finally(() => setPendingBackgroundVideoLoading(file, false));
          }}
        />
      </ProfileInspectorField>

      {previewUrl ? (
        <>
          <ProfileInspectorGroup title={t("themeCreator.groups.image")}>
            {imageSliders.map(renderSlider)}
          </ProfileInspectorGroup>

          <Stack direction="column" spacing={1.5}>
            <ListSectionHeader
              name={t("themeCreator.groups.surfaceOpacity")}
              open={surfacesOpen}
              onToggle={() => setSurfacesOpen((open) => !open)}
            />
            {surfacesOpen && (
              <Stack direction="column" spacing={2}>
                {surfaceSliders.map(renderSlider)}
              </Stack>
            )}
          </Stack>
        </>
      ) : (
        <Typography level="body-xs" textColor="muted">
          {t("themeCreator.wallpaper.empty")}
        </Typography>
      )}
    </Stack>
  );
});
