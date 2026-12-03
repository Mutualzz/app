import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  onConfirm: () => Promise<void>;
}

export const SwitchRuntimeConfirm = observer(({ onConfirm }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const [pending, setPending] = useState(false);

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(420px, 90vw)"
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("desktop.newRuntimeConfirmTitle")}
      </Typography>
      <Typography mb={2.5}>{t("desktop.newRuntimeConfirmBody")}</Typography>
      <Stack spacing={1.25} direction="row">
        <Button
          color="neutral"
          expand
          size="lg"
          onClick={() => closeModal()}
          disabled={pending}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          expand
          size="lg"
          loading={pending}
          onClick={async () => {
            setPending(true);
            try {
              await onConfirm();
            } catch {
              setPending(false);
              closeModal();
            }
          }}
        >
          {t("desktop.newRuntimeConfirm")}
        </Button>
      </Stack>
    </Paper>
  );
});
