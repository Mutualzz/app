import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { ListSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type {
  APIApplication,
  APIApplicationBotWithToken
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { BotEditor } from "./BotEditor";
import { BotTokenCard } from "./BotTokenCard";
import { useApplicationBot, useApplicationBotUser } from "./useApplicationBot";

interface Props {
  application: APIApplication;
}

export const ApplicationBot = observer(({ application }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const [token, setToken] = useState<string | null>(null);
  const {
    bot,
    error: botError,
    isLoading,
    setBot
  } = useApplicationBot(application.id);
  const {
    botUser,
    error: botUserError,
    setBotUser
  } = useApplicationBotUser(application.id, !!bot);
  const botPath = `/applications/${application.id}/bot`;

  const { mutate: requestToken, isPending: requestingToken } = useMutation({
    mutationFn: () =>
      app.rest.post<APIApplicationBotWithToken>(
        bot ? `${botPath}/token` : botPath
      ),
    onSuccess: ({ token: newToken, ...updatedBot }) => {
      setToken(newToken);
      setBot(updatedBot);
    },
    onError: (error) =>
      toast.error(formatRestError(error, t("applications.error")))
  });

  const loadError = botError ?? botUserError;

  return (
    <Stack direction="column" spacing={4}>
      {loadError && (
        <Typography textAlign="center" textColor="muted" py={6}>
          {formatRestError(loadError, t("applications.error"))}
        </Typography>
      )}

      {!loadError && (isLoading || (bot && !botUser)) && (
        <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
      )}

      {bot === null && (
        <SettingsCard title={t("bot.title")} description={t("bot.intro")}>
          <Button
            color="success"
            loading={requestingToken}
            disabled={requestingToken}
            onClick={() => requestToken()}
            css={{ alignSelf: "flex-start" }}
          >
            {t("bot.create")}
          </Button>
        </SettingsCard>
      )}

      {bot && botUser && (
        <BotEditor
          bot={bot}
          botUser={botUser}
          onBotChange={setBot}
          onBotUserChange={setBotUser}
        >
          <BotTokenCard
            token={token}
            busy={requestingToken}
            onReset={() => requestToken()}
          />
        </BotEditor>
      )}
    </Stack>
  );
});
