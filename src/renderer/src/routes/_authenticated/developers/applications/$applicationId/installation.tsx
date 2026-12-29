import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { ApplicationBotGate } from "@components/Developers/bot/ApplicationBotGate";
import { InstallationEditor } from "@components/Developers/bot/InstallationEditor";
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
        <ApplicationBotGate key={application.id} application={application}>
          {(bot, setBot) => (
            <InstallationEditor bot={bot} onBotChange={setBot} />
          )}
        </ApplicationBotGate>
      )}
    </ApplicationPage>
  );
}
