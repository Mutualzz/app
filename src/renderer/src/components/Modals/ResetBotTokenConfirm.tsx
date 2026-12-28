import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  onConfirm: () => void;
}

export const ResetBotTokenConfirm = observer(({ onConfirm }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(420px, 90vw)"
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("bot.resetToken")}
      </Typography>
      <Typography mb={2.5}>{t("bot.resetConfirm")}</Typography>
      <Stack spacing={1.25} direction="row">
        <Button color="neutral" expand size="lg" onClick={() => closeModal()}>
          {tCommon("cancel")}
        </Button>
        <Button
          color="danger"
          expand
          size="lg"
          onClick={() => {
            closeModal();
            onConfirm();
          }}
        >
          {t("bot.resetToken")}
        </Button>
      </Stack>
    </Paper>
  );
});
