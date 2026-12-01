import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  discordOAuthNativeReturnUrl,
  isNativeDiscordOAuthClient,
  type DiscordOAuthExchangeResult
} from "@mutualzz/client";
import type { APIPrivateUser } from "@mutualzz/types";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { isElectron } from "@utils/index";
import {
  returnToDiscordImport,
  takeDiscordImportStart
} from "@renderer/utils/discordImportReturn";
import {
  isAppOAuthState,
  rememberOAuthVerifier,
  takeOAuthVerifier
} from "@renderer/utils/oauthVerifier";

const KNOWN_RESULT_ERRORS: Record<string, string> = {
  access_denied: "discordAuth.cancelled",
  email_exists: "discordAuth.emailExists",
  import_no_guild: "discordAuth.importNoGuild"
};

const exchangeFailureKey = (error: unknown) => {
  const { status, message } = (error ?? {}) as {
    status?: number;
    message?: string;
  };
  if (status === 400 && message === "OAuth state expired")
    return "discordAuth.stateExpired";
  if (status === 409) return "discordAuth.alreadyLinked";
  return null;
};

const MOBILE_USER_AGENT = /android|iphone|ipad|ipod/i;

export const Route = createFileRoute("/auth/discord/callback")({
  component: observer(DiscordCallbackPage),
  validateSearch: (search: Record<string, unknown>) => ({
    code: (search.code as string | undefined) ?? undefined,
    state: (search.state as string | undefined) ?? undefined,
    error: (search.error as string | undefined) ?? undefined
  })
});

function DiscordCallbackPage() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("settings");
  const search = Route.useSearch();
  const [message, setMessage] = useState(t("discordAuth.processing"));
  const [failed, setFailed] = useState(false);
  const [appUrl, setAppUrl] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;

    const showFailure = (failureMessage: string) => {
      setMessage(failureMessage);
      setFailed(true);
    };

    const showResultError = (errorCode: string) => {
      const knownKey = KNOWN_RESULT_ERRORS[errorCode];
      showFailure(
        knownKey
          ? t(knownKey)
          : t("discordAuth.errorWithReason", { reason: errorCode })
      );
    };

    const openApp = (params: Record<string, string>) => {
      const url = `mutualzz://auth/discord?${new URLSearchParams(params)}`;
      setAppUrl(url);
      window.location.href = url;
    };

    if (search.error) {
      handled.current = true;
      const { error, state } = search;

      if (state && isAppOAuthState(state)) {
        showResultError(error);
        if (!MOBILE_USER_AGENT.test(navigator.userAgent))
          openApp({ error, state });
        return;
      }

      const startedHere = state ? takeOAuthVerifier(state) : undefined;
      if (!state || !startedHere || error !== "access_denied") {
        showResultError(error);
        return;
      }

      toast.info(t("discordAuth.cancelled"), {
        toastId: "discord-auth-cancelled"
      });
      if (takeDiscordImportStart(state)) returnToDiscordImport();
      navigate({ to: "/app", replace: true });
      return;
    }

    const applyResult = (
      result: DiscordOAuthExchangeResult,
      verifier: string | undefined
    ) => {
      const nativeUrl = discordOAuthNativeReturnUrl(result);
      if (
        nativeUrl &&
        !isElectron &&
        isNativeDiscordOAuthClient(result.client)
      ) {
        window.location.href = nativeUrl;
        return;
      }

      if (result.result === "token") {
        app.setToken(result.token);
        navigate({ to: "/app", replace: true });
        return;
      }

      if (result.result === "pending") {
        if (verifier) rememberOAuthVerifier(result.pendingId, verifier);
        navigate({
          to: "/register/discord",
          replace: true,
          search: { pending: result.pendingId }
        });
        return;
      }

      if (result.result === "linked") {
        sessionStorage.setItem("settings-return", "connections");
        void app.rest.get<APIPrivateUser>("/@me").then((user) => {
          app.setUser(user);
          void app.profiles.resolve(user.id, true);
          navigate({ to: "/app", replace: true });
        });
        return;
      }

      if (result.result === "import") {
        returnToDiscordImport(result.guildId);
        navigate({ to: "/app", replace: true });
        return;
      }

      if (result.result === "error") {
        showResultError(result.error);
        return;
      }

      showFailure(t("discordAuth.error"));
    };

    if (search.code && search.state) {
      handled.current = true;

      if (isAppOAuthState(search.state)) {
        setMessage(t("discordAuth.continueInApp"));
        openApp({ code: search.code, state: search.state });
        return;
      }

      const verifier = takeOAuthVerifier(search.state);
      void app.rest
        .post<DiscordOAuthExchangeResult>("auth/discord/exchange", {
          code: search.code,
          state: search.state,
          verifier
        })
        .then((result) => applyResult(result, verifier))
        .catch((error: unknown) => {
          const knownKey = exchangeFailureKey(error);
          const reason = (error as { message?: string } | null)?.message;
          showFailure(
            knownKey
              ? t(knownKey)
              : reason
                ? t("discordAuth.errorWithReason", { reason })
                : t("discordAuth.error")
          );
        });
      return;
    }

    showFailure(t("discordAuth.invalidCallback"));
  }, [app, navigate, search, t]);

  if (app.token && !search.error && !search.code) {
    return <Navigate to="/app" replace />;
  }

  return (
    <Stack
      width="100%"
      height="100%"
      alignItems="center"
      justifyContent="center"
      direction="column"
      spacing={2}
    >
      <Typography level="body-lg" textAlign="center">
        {message}
      </Typography>
      {failed ? (
        <Typography level="body-sm" textColor="muted" textAlign="center">
          {t("discordAuth.retryHint")}
        </Typography>
      ) : null}
      {appUrl || failed ? (
        <Button
          onClick={() => {
            if (appUrl) window.location.href = appUrl;
            else navigate({ to: "/app", replace: true });
          }}
        >
          {t("discordAuth.openApp")}
        </Button>
      ) : null}
    </Stack>
  );
}
