import { Button } from "@components/Button";
import { ResetBotTokenConfirm } from "@components/Modals/ResetBotTokenConfirm";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useModal } from "@contexts/Modal.context";
import { Stack, Typography } from "@mutualzz/ui-web";
import { copyText } from "@utils/copyText";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  token: string | null;
  busy: boolean;
  onReset: () => void;
}

export const BotTokenCard = ({ token, busy, onReset }: Props) => {
  const { t } = useTranslation("settings");
  const { openModal } = useModal();

  const copyToken = async () => {
    if (!token) return;
    await copyText(token);
    toast.success(t("applications.copied"));
  };

  return (
    <SettingsCard
      title={t("bot.token")}
      description={token ? t("bot.tokenOnce") : t("bot.tokenHint")}
    >
      {token && (
        <Typography
          level="body-sm"
          fontFamily="monospace"
          css={{ overflowWrap: "anywhere", userSelect: "text" }}
        >
          {token}
        </Typography>
      )}
      <Stack direction="row" spacing={1.25}>
        {token && (
          <Button size="sm" variant="outlined" onClick={() => void copyToken()}>
            {t("bot.copyToken")}
          </Button>
        )}
        <Button
          size="sm"
          variant="outlined"
          color="danger"
          loading={busy}
          disabled={busy}
          onClick={() =>
            openModal(
              "reset-bot-token",
              <ResetBotTokenConfirm onConfirm={onReset} />
            )
          }
        >
          {t("bot.resetToken")}
        </Button>
      </Stack>
    </SettingsCard>
  );
};
