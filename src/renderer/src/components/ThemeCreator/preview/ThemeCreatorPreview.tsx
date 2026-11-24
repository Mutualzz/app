import { Button as EditorButton } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import {
  formatColor,
  isValidGradient,
  resolveWallpaperDimOverlay,
  resolveWallpaperImageFilter,
  resolveWallpaperScrim,
  resolveWallpaperSettings
} from "@mutualzz/ui-core";
import {
  CircularProgress,
  ScopedThemeProvider,
  Stack,
  Typography,
  WallpaperMedia
} from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { Theme } from "@emotion/react";
import { useDeferredValue, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { MockChannelHeader } from "../mock/MockChannelHeader";
import { MockChat } from "../mock/MockChat";
import { MockMemberList } from "../mock/MockMemberList";
import { MockSidebar } from "../mock/MockSidebar";
import { usePreviewData } from "../mock/usePreviewData";

export const ThemeCreatorPreview = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const previewTheme = app.themeCreator.buildPreviewEmotion();
  const deferredPreviewTheme = useDeferredValue(previewTheme);
  const [embossed, setEmbossed] = useState(!!app.settings?.preferEmbossed);

  return (
    <Stack direction="column" width="100%" height="100%" spacing={1.5}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Stack flex={1} />
        <EditorButton
          size="sm"
          variant={embossed ? "plain" : "soft"}
          onClick={() => setEmbossed(false)}
        >
          {t("themeCreator.mock.style.flat")}
        </EditorButton>
        <EditorButton
          size="sm"
          variant={embossed ? "soft" : "plain"}
          onClick={() => setEmbossed(true)}
        >
          {t("themeCreator.mock.style.embossed")}
        </EditorButton>
      </Stack>

      <Stack
        direction="column"
        position="relative"
        flex={1}
        minHeight={0}
        width="100%"
      >
        <PreviewCanvas
          previewTheme={deferredPreviewTheme}
          embossed={embossed}
        />
        {app.themeCreator.pendingBackgroundVideoLoading && (
          <Paper
            position="absolute"
            bottom={16}
            left="50%"
            direction="row"
            alignItems="center"
            spacing={1}
            px={1.75}
            py={0.75}
            borderRadius={9999}
            variant="elevation"
            elevation={5}
            css={{ transform: "translateX(-50%)", pointerEvents: "none" }}
          >
            <CircularProgress size="sm" />
            <Typography level="body-sm">
              {t("themeCreator.wallpaper.preparingPreview")}
            </Typography>
          </Paper>
        )}
      </Stack>
    </Stack>
  );
});

interface PreviewCanvasProps {
  previewTheme: Theme;
  embossed: boolean;
}

const PreviewCanvas = observer(
  ({ previewTheme, embossed }: PreviewCanvasProps) => {
    const previewData = usePreviewData();

    const wallpaperUrl = previewTheme.backgroundImageUrl;
    const wallpaperBlur = resolveWallpaperSettings(previewTheme).blur;
    const dimColor = resolveWallpaperDimOverlay(previewTheme);
    const scrimColor = resolveWallpaperScrim(previewTheme);

    const backgroundStyle: CSSProperties = {
      background: wallpaperUrl
        ? formatColor(
            isValidGradient(previewTheme.colors.background)
              ? previewTheme.colors.surface
              : previewTheme.colors.background
          )
        : previewTheme.colors.background
    };

    const containerStyle: CSSProperties = {
      ...backgroundStyle,
      position: "relative",
      isolation: "isolate",
      display: "flex",
      width: "100%",
      flex: 1,
      minHeight: 0,
      overflow: "hidden",
      borderRadius: 12,
      border: `1px solid ${formatColor(previewTheme.colors.neutral, { alpha: 35, format: "hexa" })}`,
      boxShadow: "0 8px 32px rgba(0, 0, 0, 0.35)",
      fontFamily: previewTheme.typography.fontFamily,
      color: previewTheme.typography.colors.primary
    };

    return (
      <ScopedThemeProvider theme={previewTheme} style={containerStyle}>
        {wallpaperUrl && (
          <>
            <WallpaperMedia
              imageUrl={wallpaperUrl}
              videoUrl={previewTheme.backgroundVideoUrl}
              style={{
                position: "absolute",
                top: -wallpaperBlur * 2,
                left: -wallpaperBlur * 2,
                width: `calc(100% + ${wallpaperBlur * 4}px)`,
                height: `calc(100% + ${wallpaperBlur * 4}px)`,
                maxWidth: "none",
                objectFit: "cover",
                objectPosition: "center",
                zIndex: -2,
                pointerEvents: "none",
                userSelect: "none",
                filter: resolveWallpaperImageFilter(previewTheme)
              }}
            />
            <div
              css={{
                position: "absolute",
                inset: 0,
                zIndex: -1,
                pointerEvents: "none",
                backgroundImage: `linear-gradient(${dimColor}, ${dimColor}), linear-gradient(${scrimColor}, ${scrimColor})`
              }}
            />
          </>
        )}
        <MockSidebar
          embossed={embossed}
          railSpaces={previewData.railSpaces}
          spaceName={previewData.spaceName}
          channelRows={previewData.channelRows}
          you={previewData.people.alice}
        />
        <Stack
          direction="column"
          flex="1 1 auto"
          overflow="hidden"
          minWidth={0}
          height="100%"
        >
          <MockChannelHeader
            embossed={embossed}
            channelName={previewData.channelName}
            topic={previewData.topic}
            spaceName={previewData.spaceName}
            pinnedAuthor={previewData.people.alice}
          />
          <Stack
            direction="row"
            flex="1 1 auto"
            overflow="hidden"
            minHeight={0}
          >
            <MockChat
              embossed={embossed}
              people={previewData.people}
              channelName={previewData.channelName}
            />
            <MockMemberList embossed={embossed} people={previewData.people} />
          </Stack>
        </Stack>
      </ScopedThemeProvider>
    );
  }
);
