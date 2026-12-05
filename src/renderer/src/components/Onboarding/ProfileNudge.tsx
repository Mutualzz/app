import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { setProfileNudgePending } from "./profileNudgeState";

export const PROFILE_NUDGE_MODAL_ID = "onboarding-profile-nudge";

export const ProfileNudge = observer(() => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const navigate = useNavigate();
  const { t } = useTranslation("settings");

  useEffect(() => setProfileNudgePending(false), []);

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(420px, 90vw)"
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("onboarding.profileNudge.title")}
      </Typography>
      <Typography mb={2.5}>
        {t("onboarding.profileNudge.description")}
      </Typography>
      <Stack spacing={1.25} direction="row">
        <Button
          color="neutral"
          expand
          size="lg"
          onClick={() => closeModal(PROFILE_NUDGE_MODAL_ID)}
        >
          {t("onboarding.profileNudge.notNow")}
        </Button>
        <Button
          expand
          size="lg"
          onClick={() => {
            closeModal(PROFILE_NUDGE_MODAL_ID);
            void navigate({ to: "/profile" });
          }}
        >
          {t("onboarding.profileNudge.customize")}
        </Button>
      </Stack>
    </Paper>
  );
});
