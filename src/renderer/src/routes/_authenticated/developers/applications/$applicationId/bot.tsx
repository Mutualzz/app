import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { ApplicationBot } from "@components/Developers/bot/ApplicationBot";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  "/_authenticated/developers/applications/$applicationId/bot"
)({
  component: ApplicationBotRoute
});

function ApplicationBotRoute() {
  const { applicationId } = Route.useParams();
  const { t } = useTranslation("settings");

  return (
    <ApplicationPage applicationId={applicationId} title={t("bot.title")}>
      {(application) => (
        <ApplicationBot key={application.id} application={application} />
      )}
    </ApplicationPage>
  );
}
