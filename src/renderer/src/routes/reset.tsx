import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { Stack } from "@mutualzz/ui-web";
import { useState } from "react";
import { InputWithLabel } from "@components/InputWithLabel";
import { Button } from "@components/Button";
import { useMutation } from "@tanstack/react-query";
import { useAppStore } from "@hooks/useStores";
import { type HttpException } from "@mutualzz/types";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/reset")({
  component: RouteComponent,
  validateSearch: (search) => ({
    token: search.token as string | undefined
  })
});

function RouteComponent() {
  const { t } = useTranslation("auth");
  const app = useAppStore();
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [error, setError] = useState<string | undefined>(undefined);

  const [values, setValues] = useState({
    password: "",
    confirmPassword: ""
  });

  const { mutate: changePassword, isPending: changingPassword } = useMutation({
    mutationKey: ["changePassword", token],
    mutationFn: () =>
      app.rest.post("/auth/reset-password", {
        token,
        ...values
      }),
    onSuccess: () => {
      navigate({
        to: "/login",
        replace: true
      });
    },
    onError: (err: HttpException) => {
      setError(err.message);
    }
  });

  if (!token) return <Navigate to="/login" replace />;

  return (
    <OnboardingFrame width={480} footer={<LanguageSelect />}>
      <Stack direction="column" spacing={6} width="100%">
        <OnboardingHeading title={t("reset.title")} />
        <Stack direction="column" spacing={4}>
          <InputWithLabel
            name="password"
            value={values.password}
            onChange={(e) =>
              setValues((prev) => ({
                ...prev,
                password: e.target.value
              }))
            }
            label={t("reset.newPassword")}
            type="password"
            apiError={error}
          />
          <InputWithLabel
            name="confirmPassword"
            value={values.confirmPassword}
            onChange={(e) =>
              setValues((prev) => ({
                ...prev,
                confirmPassword: e.target.value
              }))
            }
            label={t("reset.confirmNewPassword")}
            type="password"
          />
        </Stack>
        <Button
          size="lg"
          onClick={() => changePassword()}
          disabled={changingPassword}
          fullWidth
        >
          {t("actions.changePassword")}
        </Button>
      </Stack>
    </OnboardingFrame>
  );
}
