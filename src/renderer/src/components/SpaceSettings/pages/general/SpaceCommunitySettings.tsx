import { Button } from "@components/Button";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Paper } from "@components/Paper";
import { useSettings } from "@components/Settings/Settings.context";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { useAppStore } from "@hooks/useStores";
import type { APISpace, HttpException } from "@mutualzz/types";
import {
  Divider,
  Option,
  Select,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { CompassIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { observer } from "mobx-react-lite";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { SpaceLanguageField } from "./profile/SpaceLanguageField";
import { SpaceProfileField } from "./profile/SpaceProfileField";
import { SpaceRulesScreeningSettings } from "./SpaceRulesScreeningSettings";

const NO_RULES_CHANNEL = "none";

interface Props {
  space: Space;
}

export const SpaceCommunitySettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();
  const { navigate } = useSettings();
  const [rulesChannelId, setRulesChannelId] = useState(space.rulesChannelId);
  const [locale, setLocale] = useState(space.locale);
  const [description, setDescription] = useState(space.description ?? "");

  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel
  );
  const isOwner = !!app.account && space.ownerId === app.account.id;

  const hasChanges =
    rulesChannelId !== space.rulesChannelId ||
    locale !== space.locale ||
    description !== (space.description ?? "");

  const resetFields = (source: Space | APISpace) => {
    setRulesChannelId(source.rulesChannelId ?? null);
    setLocale(source.locale ?? null);
    setDescription(source.description ?? "");
  };

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      if (rulesChannelId !== space.rulesChannelId)
        formData.append("rulesChannelId", rulesChannelId ?? "");
      if (locale !== space.locale) formData.append("locale", locale ?? "");
      if (description !== (space.description ?? ""))
        formData.append("description", description);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      resetFields(updated);
      toast.success(t("profile.updatedSuccess"));
    },
    onError: (error: HttpException) => {
      if (isSafetyFilterError(error)) return;
      toast.error(
        error.errors?.[0]?.message ?? error.message ?? t("profile.genericError")
      );
    }
  });

  useSettingsDraft({
    dirty: hasChanges,
    saving,
    onSave: save,
    onReset: () => resetFields(space)
  });

  const sections = [
    <SpaceProfileField
      key="rules"
      label={t("community.rulesChannel")}
      description={t("community.rulesChannelDescription")}
    >
      <Select
        color="neutral"
        aria-label={t("community.rulesChannel")}
        value={rulesChannelId ?? NO_RULES_CHANNEL}
        disabled={saving}
        onValueChange={(value) =>
          setRulesChannelId(value === NO_RULES_CHANNEL ? null : String(value))
        }
      >
        <Option value={NO_RULES_CHANNEL}>
          {t("community.noRulesChannel")}
        </Option>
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
    </SpaceProfileField>,

    <SpaceLanguageField
      key="language"
      locale={locale}
      onChange={setLocale}
      disabled={saving}
    />,

    <SpaceProfileField
      key="description"
      label={t("profile.description")}
      description={t("community.descriptionHint")}
    >
      <MarkdownInput
        value={description}
        onChange={(value) => setDescription(value)}
        disabled={saving}
        placeholder={t("profile.descriptionPlaceholder")}
        emoticons={false}
        emojiPicker={false}
        gifPicker={false}
        timestampPicker={false}
        stickerPicker={false}
        mentions={false}
        minHeight={theme.spacing(20)}
      />
    </SpaceProfileField>
  ];

  return (
    <Stack direction="column" spacing={4} maxWidth={720}>
      {isOwner && (
        <Paper
          variant="outlined"
          borderRadius={12}
          p={4}
          direction="column"
          spacing={2.5}
          surfaceRole={theme.backgroundImageUrl ? "card" : undefined}
        >
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-md" fontWeight="bold">
              {t("community.growTitle")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("community.growDescription")}
            </Typography>
          </Stack>
          <Stack direction="row">
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              startDecorator={<CompassIcon weight="fill" />}
              onClick={() => navigate("explore")}
            >
              {t("community.applyDiscovery")}
            </Button>
          </Stack>
        </Paper>
      )}
      {sections.map((section, index) => (
        <Fragment key={section.key}>
          {index > 0 && <Divider lineColor="muted" css={{ opacity: 0.25 }} />}
          {section}
        </Fragment>
      ))}
      <Divider lineColor="muted" css={{ opacity: 0.25 }} />
      <SpaceRulesScreeningSettings space={space} />
    </Stack>
  );
});
