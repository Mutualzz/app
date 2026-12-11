import { Button } from "@components/Button";
import { DateOfBirthSelects } from "@components/DOBInput";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { LegalConsent } from "@components/Onboarding/LegalConsent";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import { useAppStore } from "@hooks/useStores";
import { ONBOARDING_STEPS, type HttpException } from "@mutualzz/types";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getOAuthVerifier,
  takeOAuthVerifier
} from "@renderer/utils/oauthVerifier";

export const Route = createFileRoute("/register/discord")({
  component: observer(RegisterDiscordPage),
  validateSearch: (search: Record<string, unknown>) => ({
    pending: (search.pending as string) ?? ""
  })
});

function RegisterDiscordPage() {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const navigate = useNavigate();
  const { pending } = Route.useSearch();
  const [verifier] = useState(() => getOAuthVerifier(pending));
  const [username, setUsername] = useState("");
  const [globalName, setGlobalName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const isDateOfBirthComplete = dateOfBirth
    .split("-")
    .every((datePart) => datePart !== "");
  const [error, setError] = useState<string | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      app.rest.post<{ token: string }>("auth/discord/complete", {
        pendingId: pending,
        verifier,
        username,
        globalName: globalName || undefined,
        dateOfBirth
      }),
    onSuccess: ({ token }) => {
      takeOAuthVerifier(pending);
      app.setToken(token);
      navigate({ to: "/app", replace: true });
    },
    onError: (err: HttpException) => setError(err.message)
  });

  if (!pending || !verifier) {
    return (
      <Typography textAlign="center" p={4}>
        {t("discordAuth.invalidCallback")}
      </Typography>
    );
  }

  return (
    <OnboardingFrame
      width={480}
      header={
        <OnboardingProgress
          steps={[
            "account",
            ...ONBOARDING_STEPS.filter((step) => step !== "verify")
          ]}
          current="account"
        />
      }
      footer={<LanguageSelect />}
    >
      <Stack direction="column" spacing={6}>
        <OnboardingHeading
          title={t("discordAuth.completeTitle")}
          description={t("discordAuth.completeDescription")}
        />
        <Stack direction="column" spacing={4}>
          <Stack direction="column" spacing={0.75}>
            <Typography fontWeight={500} level="body-sm">
              {t("discordAuth.username")}
            </Typography>
            <Input
              fullWidth
              size={{ xs: "md", sm: "lg" }}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Stack>
          <Stack direction="column" spacing={0.75}>
            <Typography fontWeight={500} level="body-sm">
              {t("discordAuth.displayName")}
            </Typography>
            <Input
              fullWidth
              size={{ xs: "md", sm: "lg" }}
              value={globalName}
              onChange={(e) => setGlobalName(e.target.value)}
            />
          </Stack>
          <Stack direction="column" spacing={0.75}>
            <Typography fontWeight={500} level="body-sm">
              {t("discordAuth.dateOfBirth")}
            </Typography>
            <DateOfBirthSelects onChange={setDateOfBirth} />
          </Stack>
          {error && (
            <Typography color="danger" level="body-sm">
              {error}
            </Typography>
          )}
          <Button
            size={{ xs: "md", sm: "lg" }}
            disabled={isPending || !username || !isDateOfBirthComplete}
            onClick={() => mutate()}
          >
            {t("discordAuth.finishSignup")}
          </Button>
          <LegalConsent />
        </Stack>
      </Stack>
    </OnboardingFrame>
  );
}
