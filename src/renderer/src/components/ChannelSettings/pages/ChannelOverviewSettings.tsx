import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ChannelIconField } from "@components/Channel/ChannelIconField";
import { useChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import {
  formatSlowmodeDuration,
  normalizeJSON,
  SLOWMODE_OPTIONS_SECONDS
} from "@mutualzz/client";
import { type APIChannel, ChannelType } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { type Channel } from "@stores/objects/Channel";
import { type Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
  channel: Channel;
}

type ChannelEditable = Pick<APIChannel, "name" | "topic" | "rateLimitPerUser">;

const pickEditable = (channel: Channel): ChannelEditable => {
  const json = channel.toJSON();
  return {
    name: json.name,
    topic: json.topic ?? "",
    rateLimitPerUser: json.rateLimitPerUser ?? 0
  };
};

export const ChannelOverviewSettings = observer(({ space, channel }: Props) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const app = useAppStore();
  const isCategory = channel.type === ChannelType.Category;

  const { draft, dirty, reset, setDraft, diff, commitBase } =
    useDraft<ChannelEditable>(() => pickEditable(channel), [channel.id]);

  const iconDraft = useChannelIconDraft();

  const { mutate: updateChannel, isPending: updatingChannel } = useMutation({
    mutationKey: ["update-channel", channel.id],
    mutationFn: async () => {
      const { change } = iconDraft;

      if (change?.type === "image") {
        const formData = new FormData();
        await iconDraft.appendTo(formData);
        space.updateChannel(
          await app.rest.patchFormData<APIChannel>(
            `/channels/${channel.id}`,
            formData
          )
        );
        iconDraft.select(null);
        if (!dirty) return;
      }

      space.updateChannel(
        await app.rest.patch<APIChannel>(`/channels/${channel.id}`, {
          ...normalizeJSON(diff()),
          ...(change?.type === "emoji" && {
            iconEmojiId: change.emojiId,
            iconEmojiName: change.emojiName
          }),
          ...(change?.type === "remove" && { removeIcon: true })
        })
      );
      iconDraft.select(null);
    },
    onSuccess: () => commitBase(pickEditable(channel)),
    onError: (error) => toast.error(error.message || t("profile.genericError"))
  });

  const { mutate: updateNsfw, isPending: updatingNsfw } = useMutation({
    mutationKey: ["update-channel-nsfw", channel.id],
    mutationFn: (nsfw: boolean) =>
      app.rest.patch<APIChannel, { nsfw: boolean }>(`/channels/${channel.id}`, {
        nsfw
      }),
    onSuccess: (data) => space.updateChannel(data),
    onError: (error) => toast.error(error.message || t("profile.genericError"))
  });

  const canMarkNsfw = channel.nsfw || !!app.settings?.nsfwEnabled;

  const slowmodeOptions = SLOWMODE_OPTIONS_SECONDS.map((seconds) => ({
    value: seconds.toString(),
    label:
      seconds === 0
        ? t("channels.slowmodeOff")
        : formatSlowmodeDuration(seconds, tCommon)
  }));

  useSettingsDraft({
    dirty: dirty || iconDraft.change !== null,
    saving: updatingChannel,
    canSave: !!draft.name?.trim(),
    onSave: updateChannel,
    onReset: () => {
      reset();
      iconDraft.select(null);
    }
  });

  return (
    <Stack direction="column" spacing={4}>
      <SettingsSection>
        <Stack direction="column" spacing={1.25}>
          <Typography fontWeight={500} level={{ xs: "body-sm", sm: "body-md" }}>
            {isCategory
              ? t("channels.createCategory.name")
              : t("channels.create.name")}
          </Typography>
          <MarkdownInput
            singleLine
            labelFormatting
            mentions={false}
            gifPicker={false}
            stickerPicker={false}
            timestampPicker={false}
            value={draft.name ?? ""}
            onChange={(value) => {
              setDraft((previous) => ({ ...previous, name: value }));
            }}
          />
        </Stack>

        <ChannelIconField
          space={space}
          type={channel.type}
          channel={channel}
          draft={iconDraft}
          disabled={updatingChannel}
        />

        {!isCategory && (
          <Stack direction="column" spacing={1.25}>
            <Typography
              fontWeight={500}
              level={{ xs: "body-sm", sm: "body-md" }}
            >
              {channel.isForum ? t("forum.guidelines") : t("channels.topic")}
            </Typography>
            <MarkdownInput
              value={draft.topic ?? ""}
              gifPicker={false}
              stickerPicker={false}
              onChange={(value) => {
                setDraft((previous) => ({ ...previous, topic: value }));
              }}
              minHeight={theme.spacing(28)}
            />
            <Typography level="body-xs" textColor="muted">
              {channel.isForum
                ? t("forum.guidelinesHint")
                : t("channels.topicHint")}
            </Typography>
          </Stack>
        )}

        {!isCategory && (
          <SettingsSelectField
            title={t("channels.slowmode")}
            description={
              channel.isForum
                ? t("forum.postCreationSlowmodeHint")
                : t("channels.slowmodeHint")
            }
            value={(draft.rateLimitPerUser ?? 0).toString()}
            onChange={(value) => {
              setDraft((previous) => ({
                ...previous,
                rateLimitPerUser: Number(value)
              }));
            }}
            options={slowmodeOptions}
          />
        )}
      </SettingsSection>
      {!isCategory && (
        <SettingsSection>
          <SettingsToggleRow
            title={t("nsfwSetting.channelTitle")}
            description={
              channel.nsfwLockedByStaff
                ? t("nsfwSetting.lockedByStaff")
                : canMarkNsfw
                  ? t("nsfwSetting.channelDescription")
                  : t("nsfwSetting.needsNsfw")
            }
            checked={channel.nsfw}
            disabled={updatingNsfw || !canMarkNsfw || channel.nsfwLockedByStaff}
            onChange={(checked) => updateNsfw(checked)}
          />
        </SettingsSection>
      )}
    </Stack>
  );
});
