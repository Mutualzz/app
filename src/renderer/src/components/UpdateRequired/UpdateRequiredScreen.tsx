import { useAppStore } from "@hooks/useStores";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { DownloadIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const UpdateRequiredScreen = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { updater } = app;

  const isBusy =
    updater?.stage === "checking" ||
    updater?.stage === "downloading" ||
    updater?.stage === "restarting";
  const isReady = updater?.stage === "ready";

  const body = () => {
    if (!updater) return t("updateRequired.bodyWeb");
    if (isBusy || isReady) return t("updateRequired.body");
    return t("updateRequired.notFound");
  };

  const button = () => {
    if (!updater)
      return (
        <Button size="lg" onClick={() => window.location.reload()}>
          {t("reload")}
        </Button>
      );
    if (isReady)
      return (
        <Button size="lg" onClick={() => void updater.restartForUpdate()}>
          {t("updater.restartToUpdate")}
        </Button>
      );
    return (
      <Button
        size="lg"
        disabled={isBusy}
        onClick={() => void app.checkClientVersion()}
      >
        {isBusy ? t("updater.pleaseWait") : t("retry")}
      </Button>
    );
  };

  return (
    <Stack
      direction="column"
      alignItems="center"
      justifyContent="center"
      width="100%"
      height="100%"
      gap={2}
      padding={3}
      css={{ boxSizing: "border-box" }}
    >
      <DownloadIcon size={48} weight="fill" />
      <Typography level="title-lg" css={{ textAlign: "center" }}>
        {t("updateRequired.title")}
      </Typography>
      <Typography
        level="body-md"
        textColor="secondary"
        css={{ textAlign: "center", maxWidth: 420 }}
      >
        {body()}
      </Typography>
      {button()}
      {updater?.stage === "downloading" && (
        <Typography level="body-sm" textColor="muted">
          {updater.progressLabel}
        </Typography>
      )}
    </Stack>
  );
});
