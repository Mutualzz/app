import { ApplicationGeneral } from "@components/Developers/ApplicationGeneral";
import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  "/_authenticated/developers/applications/$applicationId/"
)({
  component: ApplicationGeneralRoute
});

function ApplicationGeneralRoute() {
  const { applicationId } = Route.useParams();
  const { t } = useTranslation("settings");
  const navigate = useNavigate();

  return (
    <ApplicationPage
      applicationId={applicationId}
      title={t("developers.general")}
    >
      {(application) => (
        <ApplicationGeneral
          key={application.id}
          application={application}
          onDeleted={() => navigate({ to: "/developers", replace: true })}
        />
      )}
    </ApplicationPage>
  );
}
