import { SettingsCard } from "@components/Settings/SettingsCard";
import { useModal } from "@contexts/Modal.context";
import { Button } from "@mutualzz/ui-web";
import { PaletteIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const UserProfilePageSettings = () => {
  const { t } = useTranslation("settings");
  const navigate = useNavigate();
  const { closeModal } = useModal();

  const openProfileEditor = () => {
    closeModal();
    navigate({ to: "/profile" });
  };

  return (
    <SettingsCard description={t("profile.profilePageDescription")}>
      <Button
        color="primary"
        startDecorator={<PaletteIcon weight="fill" />}
        onClick={openProfileEditor}
      >
        {t("profile.customizeProfile")}
      </Button>
    </SettingsCard>
  );
};
