import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APIChannel,
  ChannelType,
  type HttpException
} from "@mutualzz/types";
import { Box, IconSlot, Stack, Typography } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ChannelIcon } from "./ChannelIcon";
import { ChannelIconField } from "./ChannelIconField";
import { useChannelIconDraft } from "./useChannelIconDraft";
import { Button } from "@components/Button";
import {
  ChatsTeardropIcon,
  HashIcon,
  SpeakerSimpleHighIcon
} from "@phosphor-icons/react";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { RadioCard } from "@components/RadioCard";
import { useTranslation } from "react-i18next";

interface Props {
  // Usually a category channel under which to create a new channel
  space: Space;
  parent?: Channel;
}

interface Errors {
  name?: string;
  type?: string;
  icon?: string;
  iconEmojiId?: string;
  iconEmojiName?: string;
}

export const ChannelCreateModal = observer(({ space, parent }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { closeModal } = useModal();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const [name, setName] = useState("");
  const [type, setType] = useState<ChannelType>(ChannelType.Text);

  const [isPrivate, setIsPrivate] = useState(false);
  const isInPrivateCategory = parent?.isPrivate ?? false;
  const canMakePrivate = !!space.members.me?.hasAnyPermission(
    ["ManageRoles"],
    parent
  );

  const [errors, setErrors] = useState<Errors>({});
  const iconDraft = useChannelIconDraft();

  const { mutate: createChannel, isPending: creating } = useMutation({
    mutationKey: ["create-channel", space.id, parent?.id, name, type],
    mutationFn: async (data: FormData) => {
      return app.rest.postFormData<APIChannel>("channels", data);
    },
    onSuccess: (newChannel) => {
      if (!newChannel.spaceId) return;
      closeModal();
      if (
        newChannel.type !== ChannelType.Text &&
        newChannel.type !== ChannelType.Forum
      )
        return;
      navigate({
        to: "/spaces/$spaceId/$channelId",
        params: {
          spaceId: newChannel.spaceId,
          channelId: newChannel.id
        },
        replace: true
      });
    },
    onError: (err: HttpException) => {
      err.errors.forEach((error) => {
        setErrors((prev) => ({
          ...prev,
          [error.path]: error.message
        }));
      });
    }
  });

  const handleName = (value: string) => {
    setErrors({});
    setName(value);
  };

  const handleCreate = async () => {
    if (name.trim() === "") {
      setErrors({ name: t("channels.nameEmpty") });
      return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("type", type.toString());
    if (parent) formData.append("parentId", parent.id);
    if (isPrivate && canMakePrivate && !isInPrivateCategory)
      formData.append("private", "true");
    await iconDraft.appendTo(formData);
    if (space.id) formData.append("spaceId", space.id);

    createChannel(formData);
  };

  const typeOptions = [
    {
      type: ChannelType.Text,
      icon: <HashIcon weight="bold" />,
      label: t("channels.create.text"),
      description: t("channels.create.textDescription")
    },
    {
      type: ChannelType.Voice,
      icon: <SpeakerSimpleHighIcon weight="fill" />,
      label: t("channels.create.voice"),
      description: t("channels.create.voiceDescription")
    },
    {
      type: ChannelType.Forum,
      icon: <ChatsTeardropIcon weight="fill" />,
      label: t("channels.create.forum"),
      description: t("channels.create.forumDescription")
    }
  ];

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={3}
      width={520}
      maxWidth="90vw"
      maxHeight="85vh"
      overflow="auto"
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        if (event.target instanceof HTMLButtonElement) return;
        void handleCreate();
      }}
    >
      <Stack direction="column" spacing={0.5}>
        <Typography level="h5" fontWeight="bold">
          {t("channels.create.title")}
        </Typography>
        {parent?.name && (
          <Typography level="body-sm" textColor="muted">
            {t("channels.create.inCategory", { name: parent.name })}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <Typography level="body-sm" weight={500}>
          {t("channels.create.type")}
        </Typography>
        <Stack
          direction="column"
          spacing={1.25}
          role="radiogroup"
          aria-label={t("channels.create.type")}
        >
          {typeOptions.map((option) => (
            <RadioCard
              key={option.type}
              selected={type === option.type}
              disabled={creating}
              onSelect={() => setType(option.type)}
              icon={option.icon}
              title={option.label}
              description={option.description}
            />
          ))}
        </Stack>
        {errors.type && (
          <Typography level="body-sm" color="danger">
            {errors.type}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <Typography level="body-sm" weight={500}>
          {t("channels.create.name")}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <IconSlot size={18} css={{ opacity: 0.7 }}>
            <ChannelIcon type={type} />
          </IconSlot>
          <Box flex={1} minWidth={0}>
            <MarkdownInput
              singleLine
              labelFormatting
              mentions={false}
              gifPicker={false}
              stickerPicker={false}
              timestampPicker={false}
              autoFocus
              value={name}
              onChange={handleName}
              placeholder={t("channels.create.namePlaceholder")}
            />
          </Box>
        </Stack>
        {errors.name && (
          <Typography level="body-sm" color="danger">
            {errors.name}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={1.25}>
        <ChannelIconField
          space={space}
          type={type}
          draft={iconDraft}
          disabled={creating}
        />
        {(errors.icon ?? errors.iconEmojiId ?? errors.iconEmojiName) && (
          <Typography level="body-sm" color="danger">
            {errors.icon ?? errors.iconEmojiId ?? errors.iconEmojiName}
          </Typography>
        )}
      </Stack>

      {(canMakePrivate || isInPrivateCategory) && (
        <SettingsToggleRow
          title={t("channels.permissions.private")}
          description={t(
            isInPrivateCategory
              ? "channels.permissions.syncedHint"
              : "channels.permissions.privateHint"
          )}
          checked={isPrivate || isInPrivateCategory}
          disabled={creating || isInPrivateCategory}
          onChange={setIsPrivate}
        />
      )}

      <Stack direction="row" spacing={1.25}>
        <Button
          color="neutral"
          onClick={() => closeModal()}
          disabled={creating}
          expand
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          loading={creating}
          disabled={name.trim().length === 0}
          onClick={() => handleCreate()}
          expand
        >
          {t("channels.create.submit")}
        </Button>
      </Stack>
    </Paper>
  );
});
