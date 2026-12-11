import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import { normalizeJSON } from "@mutualzz/client";
import { type APIChannel, ChannelType } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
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

type ChannelEditable = Pick<APIChannel, "name" | "topic">;

const pickEditable = (channel: Channel): ChannelEditable => {
  const json = channel.toJSON();
  return {
    name: json.name,
    topic: json.topic ?? ""
  };
};

export const ChannelOverviewSettings = observer(({ space, channel }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const isCategory = channel.type === ChannelType.Category;

  const { draft, dirty, reset, setDraft, diff, commitBase } =
    useDraft<ChannelEditable>(() => pickEditable(channel), [channel.id]);

  const { mutate: updateChannel, isPending: updatingChannel } = useMutation({
    mutationKey: ["update-channel", channel.id],
    mutationFn: async () =>
      app.rest.patch<APIChannel>(
        `/channels/${channel.id}`,
        normalizeJSON(diff())
      ),
    onSuccess: (data) => {
      space.updateChannel(data);
      commitBase(pickEditable(channel));
    },
    onError: (error) => toast.error(error.message || t("profile.genericError"))
  });

  useSettingsDraft({
    dirty,
    saving: updatingChannel,
    canSave: !!draft.name?.trim(),
    onSave: updateChannel,
    onReset: reset
  });

  return (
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

      {!isCategory && (
        <Stack direction="column" spacing={1.25}>
          <Typography fontWeight={500} level={{ xs: "body-sm", sm: "body-md" }}>
            {t("channels.topic")}
          </Typography>
          <MarkdownInput
            value={draft.topic ?? ""}
            gifPicker={false}
            stickerPicker={false}
            onChange={(value) => {
              setDraft((previous) => ({ ...previous, topic: value }));
            }}
          />
          <Typography level="body-xs" textColor="muted">
            {t("channels.topicHint")}
          </Typography>
        </Stack>
      )}
    </SettingsSection>
  );
});
