import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import {
  type APIApplicationBot,
  ApplicationIntegrationType
} from "@mutualzz/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildUserInstallUrl, buildBotInviteUrl } from "@utils/appUrl";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CheckboxRow } from "../CheckboxRow";
import { BotPermissionPicker } from "./BotPermissionPicker";
import { InviteLinkCard } from "./InviteLinkCard";

interface Props {
  bot: APIApplicationBot;
  onBotChange: (bot: APIApplicationBot) => void;
}

const { SpaceInstall, UserInstall } = ApplicationIntegrationType;

const pickEditable = (bot: APIApplicationBot) => ({
  allow: BigInt(bot.defaultPermissions),
  spaceInstall: bot.integrationTypes.includes(SpaceInstall),
  userInstall: bot.integrationTypes.includes(UserInstall)
});

export const InstallationEditor = observer(({ bot, onBotChange }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const queryClient = useQueryClient();

  const { draft, dirty, reset, setDraft, commitBase } = useDraft(
    () => pickEditable(bot),
    [bot.applicationId]
  );

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.patch<APIApplicationBot>(
        `/applications/${bot.applicationId}/bot`,
        {
          defaultPermissions: draft.allow.toString(),
          integrationTypes: [
            ...(draft.spaceInstall ? [SpaceInstall] : []),
            ...(draft.userInstall ? [UserInstall] : [])
          ]
        }
      ),
    onSuccess: (saved) => {
      onBotChange(saved);
      commitBase(pickEditable(saved));
      void queryClient.invalidateQueries({
        queryKey: botInstallQueryKey(bot.applicationId)
      });
      toast.success(t("applications.saved"));
    },
    onError: (error) =>
      toast.error(formatRestError(error, t("applications.error")))
  });

  useSettingsDraft({
    dirty,
    saving,
    canSave: !saving && (draft.spaceInstall || draft.userInstall),
    onSave: () => save(),
    onReset: reset
  });

  return (
    <>
      <SettingsCard title={t("bot.installationContexts")}>
        <CheckboxRow
          title={t("bot.spaceInstall")}
          description={t("bot.spaceInstallHint")}
          checked={draft.spaceInstall}
          disabled={saving || !draft.userInstall}
          onChange={(spaceInstall) =>
            setDraft((previous) => ({ ...previous, spaceInstall }))
          }
        />
        <CheckboxRow
          title={t("bot.userInstall")}
          description={t("bot.userInstallHint")}
          checked={draft.userInstall}
          disabled={saving || !draft.spaceInstall}
          onChange={(userInstall) =>
            setDraft((previous) => ({ ...previous, userInstall }))
          }
        />
      </SettingsCard>
      <InviteLinkCard
        title={t("bot.link")}
        description={t("bot.linkHint")}
        link={
          draft.spaceInstall
            ? buildBotInviteUrl(bot.applicationId, draft.allow)
            : buildUserInstallUrl(bot.applicationId)
        }
      />
      {draft.spaceInstall && (
        <BotPermissionPicker
          title={t("bot.permissions")}
          description={t("bot.permissionsHint")}
          permissions={draft.allow}
          disabled={saving}
          onChange={(allow) => setDraft((previous) => ({ ...previous, allow }))}
        />
      )}
    </>
  );
});
