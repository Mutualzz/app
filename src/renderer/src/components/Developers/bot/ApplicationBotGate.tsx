import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDrafts } from "@components/Settings/SettingsDrafts.context";
import { ListSkeleton } from "@components/Skeletons";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication, APIApplicationBot } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useApplicationBot } from "./useApplicationBot";

interface Props {
  application: APIApplication;
  children: (
    bot: APIApplicationBot,
    setBot: (bot: APIApplicationBot) => void
  ) => ReactNode;
}

export const ApplicationBotGate = ({ application, children }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const navigate = useNavigate();
  const { leave } = useSettingsDrafts();
  const { bot, error, isLoading, setBot } = useApplicationBot(application.id);

  if (isLoading)
    return <ListSkeleton label={tChat("loading")} count={2} leading="icon" />;

  if (bot) return children(bot, setBot);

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
