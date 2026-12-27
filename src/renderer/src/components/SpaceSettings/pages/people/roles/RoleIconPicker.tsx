import { imageExtensions } from "@utils/jxl";
import { twemojiFileName } from "@mutualzz/client";
import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { roleIconSource } from "@components/Role/RoleIcon";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useAppStore } from "@hooks/useStores";
import { FileUploader } from "@mateie/react-drag-drop-files";
import { Box, Button, Popover, Stack, Typography } from "@mutualzz/ui-web";
import { ShieldIcon } from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import type { Role } from "@stores/objects/Role";
import { type PickerEmoji } from "@utils/emojis/emojiPickerData";
import { type SkinTone } from "@utils/emojis/emojiSprite";
import { getEmoji } from "@utils/emojis/emojis";
import { TWEMOJI_URL } from "@utils/urls";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export type RoleIconChange =
  | { type: "upload"; file: File; previewUrl: string }
  | { type: "unicode"; emoji: string; previewUrl: string }
  | { type: "custom"; emojiId: string; previewUrl: string }
  | { type: "remove" };

interface Props {
  role: Role;
  change: RoleIconChange | null;
  disabled: boolean;
  onChange: (change: RoleIconChange | null) => void;
}

const SKIN_MODIFIERS: Record<string, string> = {
  "1F3FB": "\u{1F3FB}",
  "1F3FC": "\u{1F3FC}",
  "1F3FD": "\u{1F3FD}",
  "1F3FE": "\u{1F3FE}",
  "1F3FF": "\u{1F3FF}"
};

const ICON_PREVIEW_SIZE = 48;

export const RoleIconPicker = observer(
  ({ role, change, disabled, onChange }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const [activeTab, setActiveTab] = useState<"emoji" | "gifs" | "stickers">(
      "emoji"
    );
    const [pickerOpen, setPickerOpen] = useState(false);

    const previewSource = (() => {
      if (!change) return roleIconSource(role);
      if (change.type === "remove") return null;
      return change.previewUrl;
    })();

    const handleUpload = (file: File | File[]) => {
      const uploaded = Array.isArray(file) ? file[0] : file;
      if (!uploaded) return;
      onChange({
        type: "upload",
        file: uploaded,
        previewUrl: URL.createObjectURL(uploaded)
      });
    };

    const handleSelectEmoji = (
      pickerEmoji: PickerEmoji,
      skinTone: SkinTone
    ) => {
      const emoji = getEmoji(pickerEmoji.shortName);
      if (!emoji) return;

      let selected = emoji;
      if (skinTone && emoji.skins) {
        const modifier = SKIN_MODIFIERS[skinTone];
        const skinVariant = emoji.skins.find((skin) =>
          skin.emoji.includes(modifier)
        );
        if (skinVariant) selected = skinVariant;
      }

      onChange({
        type: "unicode",
        emoji: selected.emoji,
        previewUrl: `${TWEMOJI_URL}/${twemojiFileName(selected.hexcode)}.svg`
      });
      setPickerOpen(false);
    };

    const handleSelectCustomEmoji = (emoji: Expression) => {
      onChange({ type: "custom", emojiId: emoji.id, previewUrl: emoji.url });
      setPickerOpen(false);
    };

    return (
      <SettingsCard
        title={t("roles.display.roleIcon")}
        description={t("roles.display.roleIconHint")}
      >
        <Stack direction="row" alignItems="center" spacing={3}>
          <Box
            width={ICON_PREVIEW_SIZE}
            height={ICON_PREVIEW_SIZE}
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}
          >
            {previewSource ? (
              <img
                src={previewSource}
                alt=""
                draggable={false}
                css={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <ShieldIcon
                weight="fill"
                size={ICON_PREVIEW_SIZE * 0.75}
                color={role.color}
              />
            )}
          </Box>
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <FileUploader
              types={imageExtensions()}
              handleChange={handleUpload}
              disabled={disabled}
            >
              <Button size="sm" variant="soft" disabled={disabled}>
                {t("roles.display.uploadIcon")}
              </Button>
            </FileUploader>
            <Popover
              isOpen={pickerOpen}
              onOpenChange={setPickerOpen}
              placement="top"
              trigger={
                <Button size="sm" variant="soft" disabled={disabled}>
                  {t("roles.display.chooseEmoji")}
                </Button>
              }
            >
              <EmojiPicker
                onSelectEmoji={handleSelectEmoji}
                onSelectCustomEmoji={handleSelectCustomEmoji}
                customEmojiFilter={(emoji) =>
                  !!role.space?.expressions.has(emoji.id) ||
                  (!emoji.spaceId && emoji.authorId === app.account?.id)
                }
                activeTab={activeTab}
                onTabChange={setActiveTab}
                disableGif
                disableStickers
              />
            </Popover>
            {previewSource && (
              <Button
                size="sm"
                variant="plain"
                color="danger"
                disabled={disabled}
                onClick={() =>
                  onChange(role.hasIcon ? { type: "remove" } : null)
                }
              >
                {t("roles.display.removeIcon")}
              </Button>
            )}
          </Stack>
        </Stack>
        <Typography level="body-xs" textColor="muted">
          {t("roles.display.roleIconSize")}
        </Typography>
      </SettingsCard>
    );
  }
);
