import { Link } from "@components/Link";
import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { Stack, Typography } from "@mutualzz/ui-web";
import { DISCORD_IMPORT_PAGE } from "@renderer/utils/discordImportReturn";
import { useTranslation } from "react-i18next";

interface Props {
  disabled?: boolean;
}

export const DiscordImportLink = ({ disabled }: Props) => {
  const { t } = useTranslation("auth");
  const { openModal, closeModal } = useModal();

  const openDiscordImport = () => {
    closeModal();
    openModal(
      "user-settings",
      <UserSettingsModal redirectTo={DISCORD_IMPORT_PAGE} />
    );
  };

  return (
    <Stack mt={2.5} alignItems="center" spacing={2}>
      <Typography>{t("onboarding.discordImport.movingFromDiscord")}</Typography>
      <Link
        variant="plain"
        color="success"
        underline="always"
        disabled={disabled}
        onClick={openDiscordImport}
      >
        {t("onboarding.discordImport.importServer")}
      </Link>
    </Stack>
  );
};
