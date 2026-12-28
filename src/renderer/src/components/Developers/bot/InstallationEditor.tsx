import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { SpaceRoleEditPermissions } from "@components/SpaceSettings/pages/people/roles/SpaceRoleEditPermissions";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplicationBot } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { buildAddBotUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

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
  const addLink = buildAddBotUrl(bot.applicationId);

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

  const copyLink = async () => {
    await copyText(addLink);
    toast.success(t("applications.copied"));
  };

  return (
    <>
      <SettingsCard title={t("bot.link")} description={t("bot.linkHint")}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography
            level="body-sm"
            fontFamily="monospace"
            flex={1}
            minWidth={0}
            css={{ overflowWrap: "anywhere", userSelect: "text" }}
          >
            {addLink}
          </Typography>
          <Button
            size="sm"
            variant="outlined"
            onClick={() => void copyLink()}
            css={{ flexShrink: 0 }}
          >
            {t("bot.copyLink")}
          </Button>
        </Stack>
      </SettingsCard>

      <Stack direction="column" spacing={0.5}>
        <Typography level="title-sm" fontWeight={700}>
          {t("bot.permissions")}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {t("bot.permissionsHint")}
        </Typography>
      </Stack>
      <SpaceRoleEditPermissions
        changes={draft}
        disabled={saving}
        onChange={({ allow }) => setDraft({ allow })}
      />
    </>
  );
});
