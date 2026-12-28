import { Button } from "@components/Button";
import { useSettings } from "@components/Settings/Settings.context";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Link, Stack, Typography } from "@mutualzz/ui-web";
import { CodeIcon, LifebuoyIcon, SignOutIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const footerLinks = [
  { labelKey: "privacyPolicy", url: "https://mutualzz.com/privacy" },
  { labelKey: "termsOfService", url: "https://mutualzz.com/tos" },
  { labelKey: "communityGuidelines", url: "https://mutualzz.com/guidelines" },
  { labelKey: "credits", url: "https://mutualzz.com/credits" },
  { labelKey: "disclaimer", url: "https://mutualzz.com/disclaimer" },
  { labelKey: "about", url: "https://mutualzz.com/about" }
] as const;

export const UserSettingsFooter = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const navigate = useNavigate();
  const { closeModal, closeAllModals } = useModal();
  const { leave } = useSettings();

  const openSupport = () => {
    closeModal();
    navigate({ to: "/support" });
  };

  const openDevelopers = () => {
    closeModal();
    navigate({ to: "/developers" });
  };

  const handleLogout = () => {
    closeAllModals();
    void app.logout().then(() => {
      void navigate({ to: "/login", replace: true });
    });
  };

  return (
    <>
      <Button
        color="info"
        variant="plain"
        startDecorator={<CodeIcon weight="fill" />}
        horizontalAlign="left"
        onClick={() => leave(openDevelopers)}
      >
        {t("developers.title")}
      </Button>
      <Button
        color="info"
        variant="plain"
        startDecorator={<LifebuoyIcon weight="fill" />}
        horizontalAlign="left"
        onClick={() => leave(openSupport)}
      >
        {t("helpAndSupport")}
      </Button>
      <Button
        color="danger"
        variant="plain"
        startDecorator={<SignOutIcon weight="fill" />}
        horizontalAlign="left"
        onClick={() => leave(handleLogout)}
      >
        {t("logOut")}
      </Button>
      <Stack
        direction="row"
        alignItems="center"
        pt={1}
        px={1}
        columnGap={2.5}
        rowGap={1}
        css={{ flexWrap: "wrap" }}
      >
        {footerLinks.map((footerLink) => (
          <Link
            key={footerLink.url}
            href={!isElectron ? footerLink.url : undefined}
            target={!isElectron ? "_blank" : undefined}
            level="body-xs"
            onClick={async (event) => {
              if (isElectron) {
                event.preventDefault();
                await window.api.shell.openExternal(footerLink.url);
              }
            }}
            variant="plain"
            color="info"
          >
            {t(footerLink.labelKey)}
          </Link>
        ))}
      </Stack>
      {isElectron && app.versions.app && (
        <Typography level="body-xs" textColor="muted" pt={1} px={1}>
          {t("desktop.versionClassic", { version: app.versions.app })}
        </Typography>
      )}
    </>
  );
});
