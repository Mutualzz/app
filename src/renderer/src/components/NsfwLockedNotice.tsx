import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { Typography } from "@mutualzz/ui-web";
import { LockSimpleIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  kind: "space" | "channel";
}

export const NsfwLockedNotice = ({ kind }: Props) => {
  const { t } = useTranslation("space");
  const { openModal } = useModal();

  return (
    <Paper
      surfaceRole="content"
      elevation={0}
      borderRadius={0}
      flex="1 1 auto"
      height="100%"
      direction="column"
      alignItems="center"
      justifyContent="center"
      spacing={2}
      p={5}
    >
      <LockSimpleIcon size={48} weight="fill" />
      <Typography level="h5" fontWeight="bold">
        {t(kind === "space" ? "nsfwLock.spaceTitle" : "nsfwLock.channelTitle")}
      </Typography>
      <Typography level="body-md" textColor="muted" textAlign="center">
        {t("nsfwLock.body")}
      </Typography>
      <Button
        color="primary"
        onClick={() =>
          openModal(
            "user-settings",
            <UserSettingsModal redirectTo="privacy/general" />
          )
        }
      >
        {t("nsfwLock.openSettings")}
      </Button>
    </Paper>
  );
};
