import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplicationBot } from "@mutualzz/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildBotInviteUrl } from "@utils/appUrl";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { BotPermissionPicker } from "./BotPermissionPicker";
import { InviteLinkCard } from "./InviteLinkCard";

interface Props {
  bot: APIApplicationBot;
  onBotChange: (bot: APIApplicationBot) => void;
}

const pickEditable = (bot: APIApplicationBot) => ({
  allow: BigInt(bot.defaultPermissions)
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
        { defaultPermissions: draft.allow.toString() }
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
    canSave: !saving,
    onSave: () => save(),
    onReset: reset
  });

  return (
    <>
      <InviteLinkCard
        title={t("bot.link")}
        description={t("bot.linkHint")}
        link={buildBotInviteUrl(bot.applicationId, draft.allow)}
      />
      <BotPermissionPicker
        title={t("bot.permissions")}
        description={t("bot.permissionsHint")}
        permissions={draft.allow}
        disabled={saving}
        onChange={(allow) => setDraft({ allow })}
      />
    </>
  );
});
