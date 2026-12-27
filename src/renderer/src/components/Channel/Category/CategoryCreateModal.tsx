import { ChannelIconField } from "@components/Channel/ChannelIconField";
import { useChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { ChannelType, type HttpException } from "@mutualzz/types";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { FolderSimpleIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

export const CategoryCreateModal = observer(({ space }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    icon?: string;
    iconEmojiId?: string;
    iconEmojiName?: string;
  }>({});
  const iconDraft = useChannelIconDraft();
  const [isPrivate, setIsPrivate] = useState(false);
  const canMakePrivate = !!space.members.me?.hasPermission("ManageRoles");
  const iconError = errors.icon ?? errors.iconEmojiId ?? errors.iconEmojiName;

  const { mutate: createCategory, isPending: isCreating } = useMutation({
    mutationKey: ["create-category", space.id, name],
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("type", ChannelType.Category.toString());
      formData.append("spaceId", space.id);
      if (isPrivate && canMakePrivate) formData.append("private", "true");
      await iconDraft.appendTo(formData);

      return app.rest.postFormData("channels", formData);
    },
    onSuccess: () => {
      closeModal();
    },
    onError: (err: HttpException) => {
      err.errors?.forEach((error) => {
        setErrors((prev) => ({
          ...prev,
          [error.path]: error.message
        }));
      });
    }
  });

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={8}
      width={440}
      maxWidth="90vw"
      maxHeight="85vh"
      overflow="auto"
      direction="column"
      minHeight={250}
      justifyContent="space-between"
      onKeyDown={(e) => e.key === "Enter" && createCategory()}
      px={5}
    >
      <Stack direction="column" my="auto" py={5} spacing={4}>
        <Stack direction="column" spacing={1.25}>
          <Typography>{t("channels.createCategory.name")}</Typography>
          <MarkdownInput
            singleLine
            labelFormatting
            mentions={false}
            gifPicker={false}
            stickerPicker={false}
            timestampPicker={false}
            startContent={<FolderSimpleIcon weight="fill" />}
            autoFocus
            value={name}
            onChange={(value) => setName(value)}
            placeholder={t("channels.createCategory.namePlaceholder")}
          />
          {errors.name && <Typography color="danger">{errors.name}</Typography>}
        </Stack>
        <Stack direction="column" spacing={1.25}>
          <ChannelIconField
            space={space}
            type={ChannelType.Category}
            draft={iconDraft}
            disabled={isCreating}
          />
          {iconError && <Typography color="danger">{iconError}</Typography>}
        </Stack>
        {canMakePrivate && (
          <SettingsToggleRow
            title={t("channels.permissions.privateCategory")}
            description={t("channels.permissions.privateCategoryHint")}
            checked={isPrivate}
            disabled={isCreating}
            onChange={setIsPrivate}
          />
        )}
      </Stack>
      <Stack mb={2.5} spacing={1.25}>
        <Button
          color="danger"
          onClick={() => closeModal()}
          disabled={isCreating}
          expand
        >
          {tCommon("cancel")}
        </Button>
        <Button
          disabled={isCreating || name.length === 0}
          onClick={() => createCategory()}
          expand
        >
          {t("channels.createCategory.submit")}
        </Button>
      </Stack>
    </Paper>
  );
});
