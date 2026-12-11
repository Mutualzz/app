import { Link, Typography } from "@mutualzz/ui-web";
import { Trans, useTranslation } from "react-i18next";

export const LegalConsent = () => {
  const { t } = useTranslation("auth");

  return (
    <Typography level="body-xs" textColor="muted" textAlign="center">
      <Trans
        t={t}
        i18nKey="register.legalConsent"
        components={{
          terms: (
            <Link
              href="https://mutualzz.com/tos"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
            />
          ),
          privacy: (
            <Link
              href="https://mutualzz.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
            />
          )
        }}
      />
    </Typography>
  );
};
