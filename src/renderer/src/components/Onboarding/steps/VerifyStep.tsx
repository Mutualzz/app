import { Button } from "@components/Button";
import { InputWithLabel } from "@components/InputWithLabel";
import { Link } from "@components/Link";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { OnboardingStepLayout } from "../OnboardingStepLayout";

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export const VerifyStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [newEmail, setNewEmail] = useState<string | null>(null);
  const isVerified = app.account?.flags.has("Verified") ?? false;

  useEffect(() => {
    if (cooldown === 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const { mutate: sendCode, isPending: isSending } = useMutation({
    mutationFn: () => app.rest.post("/@me/send-email-code"),
    onSuccess: () => {
      setError(null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    },
    onError: (sendError) =>
      setError(formatRestError(sendError, t("onboarding.saveFailed")))
  });

  const verify = async () => {
    if (isVerified) return true;

    try {
      await app.rest.post("/@me/verify-email", { code });
      return true;
    } catch (verifyError) {
      setError(formatRestError(verifyError, t("onboarding.saveFailed")));
      return false;
    }
  };

  const { mutate: changeEmail, isPending: isChangingEmail } = useMutation({
    mutationFn: (email: string) =>
      app.rest.post("/@me/change-email-unverified", { email }),
    onSuccess: () => {
      setError(null);
      setCode("");
      setCooldown(0);
      setNewEmail(null);
    },
    onError: (changeError) =>
      setError(formatRestError(changeError, t("onboarding.saveFailed")))
  });

  const submitEmail = () => {
    if (newEmail?.trim() && !isChangingEmail) changeEmail(newEmail.trim());
  };

  return (
    <OnboardingStepLayout
      title={t("onboarding.steps.verify.title")}
      description={t("onboarding.steps.verify.description", {
        email: app.account?.email
      })}
      canSave={isVerified || (newEmail === null && code.length === CODE_LENGTH)}
      onSave={verify}
    >
      {isVerified ? (
        <Typography color="success" variant="plain">
          {t("onboarding.steps.verify.done")}
        </Typography>
      ) : newEmail !== null ? (
        <Stack direction="column" spacing={4}>
          <InputWithLabel
            name="email"
            type="text"
            label={t("account.newEmail")}
            value={newEmail}
            apiError={error}
            onChange={(event) => {
              setError(null);
              setNewEmail(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              submitEmail();
            }}
          />
          <Stack direction="row" spacing={2}>
            <Button
              variant="soft"
              loading={isChangingEmail}
              disabled={isChangingEmail || !newEmail.trim()}
              onClick={submitEmail}
            >
              {t("account.changeEmail")}
            </Button>
            <Button
              variant="plain"
              disabled={isChangingEmail}
              onClick={() => {
                setError(null);
                setNewEmail(null);
              }}
            >
              {t("common:cancel")}
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Stack direction="column" spacing={4}>
          <InputWithLabel
            name="code"
            type="text"
            inputMode="numeric"
            label={t("account.verificationCode")}
            value={code}
            apiError={error}
            onChange={(event) => {
              setError(null);
              setCode(
                event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH)
              );
            }}
          />
          <Button
            variant="soft"
            loading={isSending}
            disabled={isSending || cooldown > 0}
            onClick={() => sendCode()}
          >
            {cooldown > 0
              ? t("onboarding.steps.verify.sendAgain", { seconds: cooldown })
              : t("account.sendVerificationCode")}
          </Button>
          <Link
            variant="plain"
            color="info"
            level="body-sm"
            onClick={() => {
              setError(null);
              setNewEmail("");
            }}
          >
            {t("onboarding.steps.verify.wrongEmail")}
          </Link>
        </Stack>
      )}
    </OnboardingStepLayout>
  );
});
