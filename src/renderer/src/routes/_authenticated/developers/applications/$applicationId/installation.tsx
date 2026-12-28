import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { ApplicationInstallation } from "@components/Developers/bot/ApplicationInstallation";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  "/_authenticated/developers/applications/$applicationId/installation"
)({
  component: ApplicationInstallationRoute
});

function ApplicationInstallationRoute() {
  const { applicationId } = Route.useParams();
  const { t } = useTranslation("settings");

  return (
    <ApplicationPage
      applicationId={applicationId}
      title={t("developers.installation")}
    >
      {(application) => (
        <ApplicationInstallation
          key={application.id}
          application={application}
        />
      )}
    </ApplicationPage>
  );
}
