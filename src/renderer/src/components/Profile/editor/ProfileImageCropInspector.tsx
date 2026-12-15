import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import {
  getProfileImageCrop,
  profileImageMediaCss
} from "@components/Profile/shared/profileImageCrop.utils";
import {
  PROFILE_IMAGE_MAX_ZOOM,
  type APIProfileBlock,
  type ProfileImageBlock
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Slider, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  block: ProfileImageBlock;
  mediaUrl: string;
  isVideo: boolean;
  updateSelectedBlock: (patch: Partial<APIProfileBlock>) => void;
}

interface PanState {
  startX: number;
  startY: number;
  originFocusX: number;
  originFocusY: number;
  overflowX: number;
  overflowY: number;
}

interface MediaSize {
  width: number;
  height: number;
}

const PREVIEW_MAX_HEIGHT = 200;

const clampPercent = (value: number) =>
  Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;

export const ProfileImageCropInspector = observer(
  ({ block, mediaUrl, isVideo, updateSelectedBlock }: Props) => {
    const { t } = useTranslation("settings");
    const { theme } = useTheme();
    const panRef = useRef<PanState | null>(null);
    const [mediaSize, setMediaSize] = useState<MediaSize | null>(null);
    const [panning, setPanning] = useState(false);

    const { focusX, focusY, zoom } = getProfileImageCrop(block);
    const aspectRatio = block.height > 0 ? block.width / block.height : 1;
    const isAdjusted = focusX !== 50 || focusY !== 50 || zoom !== 1;
    const previewBackground = formatColor(theme.colors.neutral, {
      alpha: 10,
      format: "hexa"
    });

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !mediaSize) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const coverScale = Math.max(
        bounds.width / mediaSize.width,
        bounds.height / mediaSize.height
      );
      event.currentTarget.setPointerCapture(event.pointerId);
      panRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        originFocusX: focusX,
        originFocusY: focusY,
        overflowX: mediaSize.width * coverScale * zoom - bounds.width,
        overflowY: mediaSize.height * coverScale * zoom - bounds.height
      };
      setPanning(true);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
      const pan = panRef.current;
      if (!pan) return;
      const patch: Partial<ProfileImageBlock> = {};
      if (pan.overflowX > 0.5)
        patch.focusX = clampPercent(
          pan.originFocusX -
            ((event.clientX - pan.startX) / pan.overflowX) * 100
        );
      if (pan.overflowY > 0.5)
        patch.focusY = clampPercent(
          pan.originFocusY -
            ((event.clientY - pan.startY) / pan.overflowY) * 100
        );
      if (patch.focusX !== undefined || patch.focusY !== undefined)
        updateSelectedBlock(patch);
    };

    const endPan = () => {
      panRef.current = null;
      setPanning(false);
    };

    const mediaCss = {
      ...profileImageMediaCss(block),
      display: "block",
      pointerEvents: "none" as const,
      userSelect: "none" as const
    };

    return (
      <ProfileInspectorField
        label={t("profile.inspector.crop.title")}
        hint={t("profile.inspector.crop.hint")}
        onReset={
          isAdjusted
            ? () =>
                updateSelectedBlock({
                  focusX: undefined,
                  focusY: undefined,
                  zoom: undefined
                })
            : undefined
        }
      >
        <Box
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPan}
          onPointerCancel={endPan}
          css={{
            position: "relative",
            width: "100%",
            maxWidth: PREVIEW_MAX_HEIGHT * aspectRatio,
            aspectRatio: String(aspectRatio),
            margin: "0 auto",
            overflow: "hidden",
            borderRadius: 8,
            background: previewBackground,
            cursor: panning ? "grabbing" : "grab",
            touchAction: "none"
          }}
        >
          {isVideo ? (
            <video
              src={mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              onLoadedMetadata={(event) =>
                setMediaSize({
                  width: event.currentTarget.videoWidth,
                  height: event.currentTarget.videoHeight
                })
              }
              css={mediaCss}
            />
          ) : (
            <img
              src={mediaUrl}
              alt=""
              draggable={false}
              onLoad={(event) =>
                setMediaSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight
                })
              }
              css={mediaCss}
            />
          )}
        </Box>
        <ProfileInspectorField
          label={t("profile.inspector.crop.zoom")}
          value={`${Math.round(zoom * 100)}%`}
        >
          <Slider
            min={1}
            max={PROFILE_IMAGE_MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(_, value) =>
              updateSelectedBlock({
                zoom: (value as number) === 1 ? undefined : (value as number)
              })
            }
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${Math.round(value * 100)}%`}
          />
        </ProfileInspectorField>
      </ProfileInspectorField>
    );
  }
);
