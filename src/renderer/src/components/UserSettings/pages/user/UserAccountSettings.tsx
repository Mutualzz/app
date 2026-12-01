import { maskEmail } from "@mutualzz/client";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { useSettings } from "@components/Settings/Settings.context";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useModal } from "@contexts/Modal.context";
import { EmailVerifyCode } from "@components/Modals/EmailVerifyCode";
import { Link } from "@components/Link";
import { EmailChange } from "@components/Modals/EmailChange";
import { UsernameChange } from "@components/Modals/UsernameChange";
import { DeleteAccount } from "@components/Modals/DeleteAccount";
import {
  SettingsActionRow,
  SettingsSection
} from "@components/UserSettings/SettingsField";
import { useTranslation } from "react-i18next";

export const UserAccountSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { navigate: navigateSettings } = useSettings();
  const { openModal, closeAllModals } = useModal();
  const navigate = useNavigate();
  const account = app.account;

  const [hideEmail, setHideEmail] = useState(true);

  const { mutate: sendEmailVerification, isPending: sendingCode } = useMutation(
    {
      mutationKey: [`emailVerification`, account?.id],
      mutationFn: () => app.rest.post("/@me/send-email-code"),
      onSuccess: () => {
        openModal("email-verification", <EmailVerifyCode />);
      }
    }
  );

  const { mutate: sendConfirmEmail, isPending: confirmingEmail } = useMutation({
    mutationKey: [`confirmEmail`, account?.id],
    mutationFn: () => {
      if (!account?.flags.has("Verified")) return Promise.resolve();
      return app.rest.post("/@me/confirm-email");
    },
    onSuccess: () => {
      openModal("email-change", <EmailChange />);
    }
  });

  const switchToProfile = () => {
    navigateSettings("profile/page");
  };

  const toggleEmail = () => setHideEmail(!hideEmail);

  if (!account) return null;

  const maskedEmail = maskEmail(account.email ?? "");

  return (
    <Stack direction="column" flex={1} spacing={2.5}>
      <SettingsSection>
        <SettingsActionRow
          title={t("account.displayName")}
          description={account.globalName ?? t("account.notSet")}
          actionLabel={t("account.edit")}
          onClick={switchToProfile}
        />
        <SettingsActionRow
          title={t("account.username")}
          description={account.username}
          actionLabel={t("account.edit")}
          onClick={() => openModal("change-username", <UsernameChange />)}
        />
        <SettingsActionRow
          title={t("account.email")}
          description={
            <Stack direction="column" spacing={1.25}>
              {!account.flags.has("Verified") && (
                <Typography level="body-sm" variant="plain" color="danger">
                  {t("account.unverified")}
                </Typography>
              )}
              <Stack direction="row" spacing={1.25} alignItems="center">
                <Typography level="body-sm">
                  {hideEmail && account.flags.has("Verified")
                    ? maskedEmail
                    : account.email}
                </Typography>
                {account.flags.has("Verified") && (
                  <Link
                    level="body-xs"
                    onClick={toggleEmail}
                    color="info"
                    variant="plain"
                  >
                    {hideEmail ? t("account.show") : t("account.hide")}
                  </Link>
                )}
                {!account.flags.has("Verified") && (
                  <Link
                    level="body-xs"
                    onClick={() => sendEmailVerification()}
                    disabled={sendingCode}
                    variant="solid"
                    color="success"
                    css={{
                      padding: "2px 8px",
                      borderRadius: 16
                    }}
                    underline="none"
                  >
                    {t("account.verify")}
                  </Link>
                )}
              </Stack>
            </Stack>
          }
          actionLabel={t("account.edit")}
          actionDisabled={confirmingEmail}
          onClick={() => sendConfirmEmail()}
        />
      </SettingsSection>
      <SettingsSection>
        <SettingsActionRow
          title={t("onboarding.runAgain")}
          description={t("onboarding.runAgainHint")}
          actionLabel={t("onboarding.runAgainAction")}
          onClick={() => {
            closeAllModals();
            void navigate({ to: "/onboarding", search: { again: true } });
          }}
        />
      </SettingsSection>
      <SettingsSection title={t("account.dangerZone")}>
        <SettingsActionRow
          title={t("account.deleteAccount")}
          description={t("account.dangerZoneDescription")}
          actionLabel={t("account.deleteAccount")}
          actionColor="danger"
          onClick={() => openModal("delete-account", <DeleteAccount />)}
        />
      </SettingsSection>
    </Stack>
  );
});
