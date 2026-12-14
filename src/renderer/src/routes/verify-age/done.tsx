import { Stack, Typography } from "@mutualzz/ui-web";
import { seo } from "@seo";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

export const Route = createFileRoute("/verify-age/done")({
  component: VerifyAgeDone,
  head: () => ({
    meta: [
      ...seo({
        title: i18n.t("privacy.nsfwDonePageTitle", { ns: "settings" })
      })
    ]
  })
});

function VerifyAgeDone() {
  const { t } = useTranslation("settings");

  return (
    <Stack
      flex={1}
      height="100%"
      alignItems="center"
      justifyContent="center"
      spacing={2.5}
      direction="column"
      p={5}
    >
      <Typography level="h4" fontWeight="bold">
        {t("privacy.nsfwDoneTitle")}
      </Typography>
      <Typography level="body-md" textColor="muted" textAlign="center">
        {t("privacy.nsfwDoneBody")}
      </Typography>
    </Stack>
  );
}
