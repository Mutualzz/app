import { Button } from "@components/Button";
import { QuickReactionEmojiSlots } from "@components/UserSettings/QuickReactionEmojiSlots";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsSliderField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { applyChatFontScale } from "@utils/chatFontScale";
import { isElectron } from "@utils/index";
import { applyMessageLayout } from "@utils/messageLayout";
import { useAppStore } from "@hooks/useStores";
import { clearRecentEmojisStorage } from "@renderer/hooks/useRecentEmojis";
import {
  messageDisplayLabelKey,
  timestampFormatLabelKey,
  type AccountSettingsPatch
} from "@mutualzz/client";
import {
  CHAT_FONT_SCALE_MAX,
  CHAT_FONT_SCALE_MIN,
  CHAT_FONT_SCALE_STEP,
  MESSAGE_DISPLAY_OPTIONS,
  TIMESTAMP_FORMAT_OPTIONS,
  type MessageDisplay,
  type TimestampFormat
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  section: "display" | "media" | "composer";
}

export const AppMessagesSettings = observer(({ section }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const patch = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
  };

  const messageDisplayLabel = (value: MessageDisplay) =>
    t(messageDisplayLabelKey(value));

  const applyDisplay = (messageDisplay: MessageDisplay) => {
    applyMessageLayout(messageDisplay, settings.uiDensity ?? "default");
  };

  const timestampLabel = (value: TimestampFormat) =>
    t(timestampFormatLabelKey(value));

  const clearRecents = () => {
    clearRecentEmojisStorage();
    toast.success(t("composer.clearRecentEmojisDone"));
  };

  return (
    <Stack spacing={7.5} direction="column">
      {section === "display" && (
        <SettingsSection>
          <SettingsSelectField
            title={t("textAndChat.messageDisplay")}
            description={t("textAndChat.messageDisplayDescription")}
            value={settings.messageDisplay}
            onChange={(value) => {
              const messageDisplay = value as MessageDisplay;
              applyDisplay(messageDisplay);
              patch({ messageDisplay });
            }}
            options={MESSAGE_DISPLAY_OPTIONS.map((value) => ({
              value,
              label: messageDisplayLabel(value)
            }))}
          />

          <SettingsSliderField
            title={t("textAndChat.chatFontScale")}
            description={t("textAndChat.chatFontScaleDescription")}
            value={settings.chatFontScale}
            min={CHAT_FONT_SCALE_MIN}
            max={CHAT_FONT_SCALE_MAX}
            step={CHAT_FONT_SCALE_STEP}
            formatValueLabel={(value) => `${Math.round(value * 100)}%`}
            onPreviewChange={applyChatFontScale}
            commitDebounceMs={500}
            onChange={(value) => patch({ chatFontScale: value })}
          />

          <SettingsSelectField
            title={t("textAndChat.timestampFormat")}
            description={t("textAndChat.timestampFormatDescription")}
            value={settings.timestampFormat}
            onChange={(value) =>
              patch({ timestampFormat: value as TimestampFormat })
            }
            options={TIMESTAMP_FORMAT_OPTIONS.map((value) => ({
              value,
              label: timestampLabel(value)
            }))}
          />

          <SettingsToggleRow
            title={t("textAndChat.showRoleColorsInMessages")}
            description={t("textAndChat.showRoleColorsInMessagesDescription")}
            checked={settings.showRoleColorsInMessages}
            onChange={(checked) => patch({ showRoleColorsInMessages: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showRoleIcons")}
            description={t("textAndChat.showRoleIconsDescription")}
            checked={settings.showRoleIcons}
            onChange={(checked) => patch({ showRoleIcons: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showTypingIndicators")}
            description={t("textAndChat.showTypingIndicatorsDescription")}
            checked={settings.showTypingIndicators}
            onChange={(checked) => patch({ showTypingIndicators: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showCustomTypingEmojis")}
            description={t("textAndChat.showCustomTypingEmojisDescription")}
            checked={settings.showCustomTypingEmojis}
            disabled={!settings.showTypingIndicators}
            onChange={(checked) => patch({ showCustomTypingEmojis: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.confirmDeletes")}
            description={t("textAndChat.confirmDeletesDescription")}
            checked={app.confirmDeletes}
            onChange={(checked) => app.setConfirmDeletes(checked)}
          />
        </SettingsSection>
      )}

      {section === "media" && (
        <SettingsSection>
          <SettingsToggleRow
            title={t("textAndChat.showLinkEmbeds")}
            description={t("textAndChat.showLinkEmbedsDescription")}
            checked={settings.showLinkEmbeds}
            onChange={(checked) => patch({ showLinkEmbeds: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.gifAutoplay")}
            description={t("textAndChat.gifAutoplayDescription")}
            checked={settings.gifAutoplay}
            onChange={(checked) => patch({ gifAutoplay: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.revealAllSpoilers")}
            description={t("textAndChat.revealAllSpoilersDescription")}
            checked={settings.revealAllSpoilers}
            onChange={(checked) => patch({ revealAllSpoilers: checked })}
          />
        </SettingsSection>
      )}

      {section === "composer" && (
        <SettingsSection>
          <Stack direction="column" spacing={1.25}>
            <Typography level="body-md" fontWeight="bold">
              {t("composer.quickReactions")}
            </Typography>
            <QuickReactionEmojiSlots
              value={settings.quickReactionEmojis}
              onChange={(quickReactionEmojis) => patch({ quickReactionEmojis })}
            />
          </Stack>

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="column" spacing={0.5} minWidth={0} flex={1}>
              <Typography level="body-md" fontWeight="bold">
                {t("composer.clearRecentEmojis")}
              </Typography>
              <Typography level="body-sm" textColor="muted">
                {t("composer.clearRecentEmojisDescription")}
              </Typography>
            </Stack>
            <Button variant="outlined" size="sm" onClick={clearRecents}>
              {t("composer.clearRecentEmojisAction")}
            </Button>
          </Stack>

          <SettingsToggleRow
            title={t("composer.showEmojiPicker")}
            description={t("composer.showEmojiPickerDescription")}
            checked={settings.showEmojiPicker}
            onChange={(checked) => patch({ showEmojiPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showGifPicker")}
            description={t("composer.showGifPickerDescription")}
            checked={settings.showGifPicker}
            onChange={(checked) => patch({ showGifPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showStickerPicker")}
            description={t("composer.showStickerPickerDescription")}
            checked={settings.showStickerPicker}
            onChange={(checked) => patch({ showStickerPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showMarkdownToolbar")}
            description={t("composer.showMarkdownToolbarDescription")}
            checked={settings.showMarkdownToolbar}
            onChange={(checked) => patch({ showMarkdownToolbar: checked })}
          />

          <SettingsToggleRow
            title={t("composer.replyWithMention")}
            description={t("composer.replyWithMentionDescription")}
            checked={settings.replyWithMention}
            onChange={(checked) => patch({ replyWithMention: checked })}
          />

          <SettingsToggleRow
            title={t("appearance.convertEmoticons")}
            description={t("appearance.convertEmoticonsDescription")}
            checked={settings.convertEmoticons}
            onChange={(checked) => {
              patch({ convertEmoticons: checked });
              settings.flush();
            }}
          />

          {isElectron && (
            <SettingsToggleRow
              title={t("appearance.spellcheck")}
              description={t("appearance.spellcheckDescription")}
              checked={settings.spellcheckEnabled}
              onChange={() => settings.toggleSpellcheckEnabled()}
            />
          )}
        </SettingsSection>
      )}
    </Stack>
  );
});
