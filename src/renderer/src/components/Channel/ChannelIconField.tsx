import { jxlAccept } from "@utils/jxl";
import { Button } from "@components/Button";
import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { ChannelType } from "@mutualzz/types";
import {
  Box,
  Checkbox,
  Divider,
  Popover,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { ArrowClockwiseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import type { PickerEmoji } from "@utils/emojis/emojiPickerData";
import type { SkinTone } from "@utils/emojis/emojiSprite";
import { getEmoji } from "@utils/emojis/emojis";
import { observer } from "mobx-react-lite";
import { useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { useTranslation } from "react-i18next";
import { ChannelEntityIcon } from "./ChannelEntityIcon";
import { ChannelIcon } from "./ChannelIcon";
import type { ChannelIconDraft } from "./useChannelIconDraft";

interface Props {
  space: Space;
  type: ChannelType;
  channel?: Channel;
  draft: ChannelIconDraft;
  disabled?: boolean;
}

const SKIN_MODIFIERS: Record<string, string> = {
  "1F3FB": "\u{1F3FB}",
  "1F3FC": "\u{1F3FC}",
  "1F3FD": "\u{1F3FD}",
  "1F3FE": "\u{1F3FE}",
  "1F3FF": "\u{1F3FF}"
};

const ICON_PREVIEW_SIZE = 32;

export const ChannelIconField = observer(
  ({ space, type, channel, draft, disabled = false }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<"emoji" | "gifs" | "stickers">(
      "emoji"
    );
    const { change } = draft;
    const isCategory = type === ChannelType.Category;
    const canRemove = change
      ? change.type !== "remove"
      : !!channel?.hasCustomIcon;

    const handleSelectEmoji = (
      pickerEmoji: PickerEmoji,
      skinTone: SkinTone
    ) => {
      const emoji = getEmoji(pickerEmoji.shortName);
      if (!emoji) return;
      const modifier = skinTone ? SKIN_MODIFIERS[skinTone] : undefined;
      const variant = modifier
        ? emoji.skins?.find((skin) => skin.emoji.includes(modifier))
        : undefined;
      draft.select({
        type: "emoji",
        emojiId: null,
        emojiName: (variant ?? emoji).emoji
      });
      setPickerOpen(false);
    };

    const handleSelectCustomEmoji = (emoji: Expression) => {
      draft.select({ type: "emoji", emojiId: emoji.id, emojiName: null });
      setPickerOpen(false);
    };

    const preview = (() => {
      if (change?.type === "emoji")
        return (
          <ForumTagEmoji
            emojiId={change.emojiId}
            emojiName={change.emojiName}
            size={ICON_PREVIEW_SIZE}
          />
        );
      if (!change && channel)
        return <ChannelEntityIcon channel={channel} size={ICON_PREVIEW_SIZE} />;
      return <ChannelIcon type={type} size={ICON_PREVIEW_SIZE * 0.75} />;
    })();

    return (
      <Stack
        direction="column"
        spacing={2}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.stopPropagation();
        }}
      >
        <Stack direction="column" spacing={0.5}>
          <Typography level="body-sm" weight={500}>
            {isCategory
              ? t("channels.createCategory.icon")
              : t("channels.create.icon")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {isCategory
              ? t("channels.createCategory.iconHint")
              : t("channels.create.iconHint")}
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={2.5}>
          {change?.type !== "image" && (
            <Box
              width={ICON_PREVIEW_SIZE}
              height={ICON_PREVIEW_SIZE}
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
            >
              {preview}
            </Box>
          )}
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <Popover
              isOpen={pickerOpen}
              onOpenChange={setPickerOpen}
              placement="top"
              trigger={
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  disabled={disabled}
                >
                  {t("roles.display.chooseEmoji")}
                </Button>
              }
            >
              <EmojiPicker
                onSelectEmoji={handleSelectEmoji}
                onSelectCustomEmoji={handleSelectCustomEmoji}
                customEmojiFilter={(emoji) => emoji.spaceId === space.id}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                disableGif
                disableStickers
              />
            </Popover>
            <input
              ref={fileInputRef}
              type="file"
              accept={`image/png,image/gif,image/webp,image/jpeg${jxlAccept()}`}
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file)
                  draft.select({
                    type: "image",
                    file,
                    previewUrl: URL.createObjectURL(file)
                  });
                event.target.value = "";
              }}
            />
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("roles.display.uploadIcon")}
            </Button>
            {canRemove && (
              <Button
                size="sm"
                variant="plain"
                color="danger"
                disabled={disabled}
                onClick={() =>
                  draft.select(
                    channel?.hasCustomIcon ? { type: "remove" } : null
                  )
                }
              >
                {t("channels.removeIcon")}
              </Button>
            )}
          </Stack>
        </Stack>
        {change?.type === "image" && (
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
                pointerEvents: disabled ? "none" : "all",
                filter: disabled ? "blur(4px)" : "none"
              }}
            >
              <Cropper
                image={change.previewUrl}
                crop={draft.crop}
                zoom={draft.zoom}
                rotation={draft.rotation}
                aspect={1}
                cropShape={draft.rounded ? "round" : "rect"}
                showGrid={false}
                onCropChange={draft.setCrop}
                onZoomChange={draft.setZoom}
                onCropComplete={(_, areaPixels) =>
                  draft.setCroppedArea(areaPixels)
                }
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
                  value={draft.zoom}
                  onChange={(_, value) => draft.setZoom(value as number)}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(value) => `${value.toFixed(2)}x`}
                  disabled={disabled}
                />
              </Stack>
              <Divider orientation="vertical" />
              <Tooltip content={t("channels.create.rotate")}>
                <IconButton
                  onClick={() => draft.setRotation((previous) => previous + 90)}
                  aria-label={t("channels.create.rotate")}
                  size="sm"
                  disabled={disabled}
                >
                  <ArrowClockwiseIcon />
                </IconButton>
              </Tooltip>
              <Checkbox
                checked={draft.rounded}
                onChange={() => draft.setRounded((previous) => !previous)}
                disabled={disabled}
                label={t("channels.create.rounded")}
              />
            </Stack>
          </Stack>
        )}
      </Stack>
    );
  }
);
