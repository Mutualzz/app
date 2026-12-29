import { jxlAccept } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { Button } from "@components/Button";
import { InputWithLabel } from "@components/InputWithLabel";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { UserAvatar } from "@components/User/UserAvatar";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import {
  type ApplicationBotFlag,
  applicationBotFlags,
  BitField
} from "@mutualzz/bitfield";
import { formatRestError } from "@mutualzz/client";
import type { APIApplicationBot, APIUser } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ChangeEvent, type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CheckboxRow } from "../CheckboxRow";

interface Props {
  bot: APIApplicationBot;
  botUser: APIUser;
  onBotChange: (bot: APIApplicationBot) => void;
  onBotUserChange: (botUser: APIUser) => void;
  children: ReactNode;
}

const pickEditable = (bot: APIApplicationBot, botUser: APIUser) => ({
  name: botUser.globalName ?? "",
  flags: bot.flags
});

export const BotEditor = observer(
  ({ bot, botUser, onBotChange, onBotUserChange, children }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const botPath = `/applications/${bot.applicationId}/bot`;

    const { draft, dirty, reset, setDraft, diff, commitBase } = useDraft(
      () => pickEditable(bot, botUser),
      [bot.applicationId]
    );
    const flags = BitField.fromString(applicationBotFlags, draft.flags);

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: async () => {
        const { name, flags: changedFlags } = diff();

        const savedUser =
          name === undefined
            ? botUser
            : await app.rest.patch<APIUser>(`${botPath}/user`, {
                globalName: name.trim()
              });
        onBotUserChange(savedUser);

        const savedBot =
          changedFlags === undefined
            ? bot
            : await app.rest.patch<APIApplicationBot>(botPath, {
                flags: changedFlags
              });
        onBotChange(savedBot);

        return pickEditable(savedBot, savedUser);
      },
      onSuccess: (saved) => {
        commitBase(saved);
        void queryClient.invalidateQueries({
          queryKey: botInstallQueryKey(bot.applicationId)
        });
        toast.success(t("applications.saved"));
      },
      onError: (error) =>
        toast.error(formatRestError(error, t("applications.error")))
    });

    const { mutate: uploadAvatar, isPending: uploading } = useMutation({
      mutationFn: (file: File) => {
        const formData = new FormData();
        formData.append("avatar", file);
        return app.rest.patchFormData<APIUser>(`${botPath}/user`, formData);
      },
      onSuccess: onBotUserChange,
      onError: (error) => {
        if (isSafetyFilterError(error)) return;
        toast.error(formatRestError(error, t("applications.error")));
      }
    });

    useSettingsDraft({
      dirty,
      saving,
      canSave: !saving && draft.name.trim().length >= 2,
      onSave: () => save(),
      onReset: reset
    });

    const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) uploadAvatar(file);
    };

    const setFlag = (flag: ApplicationBotFlag, enabled: boolean) =>
      setDraft((previous) => ({
        ...previous,
        flags: BitField.fromString(applicationBotFlags, previous.flags)
          .set(flag, enabled)
          .toString()
      }));

    return (
      <>
        <SettingsCard>
          <Stack direction="row" alignItems="center" spacing={2}>
            <UserAvatar user={botUser} size={64} />
            <input
              ref={fileInputRef}
              type="file"
              accept={`image/png,image/jpeg,image/webp,image/gif${jxlAccept()}`}
              onChange={handleFile}
              css={{ display: "none" }}
            />
            <Button
              size="sm"
              variant="outlined"
              disabled={uploading}
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("bot.changeAvatar")}
            </Button>
          </Stack>
          <InputWithLabel
            name="bot-name"
            label={t("bot.name")}
            value={draft.name}
            maxLength={32}
            onChange={(event) => {
              const name = event.target.value;
              setDraft((previous) => ({ ...previous, name }));
            }}
          />
        </SettingsCard>

        {children}

        <SettingsCard>
          <CheckboxRow
            title={t("bot.public")}
            description={t("bot.publicHint")}
            checked={flags.has("Public")}
            onChange={(checked) => setFlag("Public", checked)}
          />
          <CheckboxRow
            title={t("bot.messageContent")}
            description={t("bot.messageContentHint")}
            checked={flags.has("MessageContent")}
            onChange={(checked) => setFlag("MessageContent", checked)}
          />
        </SettingsCard>
      </>
    );
  }
);
