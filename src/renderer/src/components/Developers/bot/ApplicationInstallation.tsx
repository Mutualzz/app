import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDrafts } from "@components/Settings/SettingsDrafts.context";
import { ListSkeleton } from "@components/Skeletons";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { InstallationEditor } from "./InstallationEditor";
import { useApplicationBot } from "./useApplicationBot";

interface Props {
  application: APIApplication;
}

export const ApplicationInstallation = ({ application }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const navigate = useNavigate();
  const { leave } = useSettingsDrafts();
  const { bot, error, isLoading, setBot } = useApplicationBot(application.id);

  if (isLoading)
    return <ListSkeleton label={tChat("loading")} count={2} leading="icon" />;

  if (bot) return <InstallationEditor bot={bot} onBotChange={setBot} />;

  if (error)
    return (
      <Typography textAlign="center" textColor="muted" py={6}>
        {formatRestError(error, t("applications.error"))}
      </Typography>
    );

  return (
    <SettingsCard title={t("bot.link")} description={t("developers.noBot")}>
      <Button
        size="sm"
        variant="outlined"
        onClick={() =>
          leave(() =>
            navigate({
              to: "/developers/applications/$applicationId/bot",
              params: { applicationId: application.id }
            })
          )
        }
        css={{ alignSelf: "flex-start" }}
      >
        {t("developers.goToBot")}
      </Button>
    </SettingsCard>
  );
};
