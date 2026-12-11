import { DOBInput } from "@components/DOBInput";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { LegalConsent } from "@components/Onboarding/LegalConsent";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import { useAppStore } from "@hooks/useStores";
import { ONBOARDING_STEPS, type HttpException } from "@mutualzz/types";
import {
  Divider,
  Input,
  type InputProps,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { validateRegister } from "@mutualzz/validators";
import { DiscordLogoIcon } from "@phosphor-icons/react";
import { seo } from "@seo";
import {
  type AnyFieldApi,
  revalidateLogic,
  useForm
} from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import { isElectron, openExternalLink } from "@utils/index";
import { toast } from "react-toastify";
import { Button } from "@renderer/components/Button";
import {
  type OAuthStart,
  rememberOAuthVerifier
} from "@renderer/utils/oauthVerifier";

export const Route = createFileRoute("/register/")({
  component: observer(Register),
  head: () => ({
    meta: [
      ...seo({
        title: i18n.t("seo.registerTitle", { ns: "auth" })
      })
    ]
  })
});

interface ApiErrors {
  email?: string;
  globalName?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
}

const InputWithLabel = ({
  apiErrors,
  field,
  label,
  ...props
}: InputProps & {
  field: AnyFieldApi;
  label: string;
  apiErrors: ApiErrors;
}) => (
  <Stack direction="column" spacing={{ xs: 0.5, sm: 0.75, md: 1 }} width="100%">
    <Typography fontWeight={500} level="body-sm">
      {label}{" "}
      {props.required && (
        <Typography variant="plain" color="danger">
          *
        </Typography>
      )}
    </Typography>
    <Input
      fullWidth
      size={{ xs: "md", sm: "lg" }}
      {...props}
      autoCapitalize="off"
      autoComplete="off"
    />
    {!field.state.meta.isValid && field.state.meta.isTouched && (
      <Typography variant="plain" color="danger" level="body-sm">
        {field.state.meta.errors[0].message}
      </Typography>
    )}
    {apiErrors[field.name as keyof ApiErrors] && (
      <Typography variant="plain" color="danger" level="body-sm">
        {apiErrors[field.name as keyof ApiErrors]}
      </Typography>
    )}
  </Stack>
);

function Register() {
  const { t } = useTranslation("auth");
  const { t: ts } = useTranslation("settings");
  const navigate = useNavigate();
  const app = useAppStore();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [apiErrors, setApiErrors] = useState<ApiErrors>({});

  const { mutate: register, isPending } = useMutation({
    mutationFn: async (values: any) =>
      app.rest.post<any, { token: string }>("auth/register", values),
    onSuccess: ({ token }) => {
      app.setToken(token);
    },
    onMutate: () => setApiErrors({}),
    onError: (error: HttpException) => {
      if (error.errors.length === 0) {
        toast.error(error.message, { toastId: "register-failed" });
        return;
      }

      setApiErrors(
        Object.fromEntries(
          error.errors.map((fieldError) => [
            fieldError.path,
            fieldError.message
          ])
        )
      );
    }
  });

  const Form = useForm({
    defaultValues: {
      email: "",
      globalName: undefined as string | undefined,
      username: "",
      password: "",
      confirmPassword: "",
      dateOfBirth: ""
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: validateRegister as any // TypeScript workaround for dynamic validation
    },
    onSubmit: ({ value }) => {
      register(value);
    }
  });

  if (app.token) return <Navigate to="/app" replace />;

  return (
    <OnboardingFrame
      header={
        <OnboardingProgress
          steps={["account", ...ONBOARDING_STEPS]}
          current="account"
        />
      }
      footer={<LanguageSelect />}
    >
      <Stack direction="column" spacing={6} alignItems="center">
        <OnboardingHeading title={t("register.title")} />
        <form
          css={{
            width: "100%"
          }}
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            Form.handleSubmit();
          }}
        >
          <Stack direction="column" spacing={4} width="100%">
            <Form.Field
              name="email"
              children={(field) => (
                <InputWithLabel
                  type="text"
                  apiErrors={apiErrors}
                  field={field}
                  name="email"
                  label={t("register.email")}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  value={field.state.value}
                  required
                />
              )}
            />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="flex-start"
              spacing={4}
            >
              <Form.Field
                name="username"
                children={(field) => (
                  <InputWithLabel
                    type="text"
                    apiErrors={apiErrors}
                    field={field}
                    name="username"
                    label={t("register.username")}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    required
                  />
                )}
              />
              <Form.Field
                name="globalName"
                children={(field) => (
                  <InputWithLabel
                    type="text"
                    apiErrors={apiErrors}
                    field={field}
                    name="globalName"
                    label={t("register.displayName")}
                    onChange={(e) =>
                      field.handleChange(
                        e.target.value.length > 0 ? e.target.value : undefined
                      )
                    }
                    onBlur={field.handleBlur}
                    value={field.state.value ?? ""}
                  />
                )}
              />
            </Stack>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="flex-start"
              spacing={4}
            >
              <Form.Field
                name="password"
                children={(field) => (
                  <InputWithLabel
                    apiErrors={apiErrors}
                    field={field}
                    name="password"
                    label={t("register.password")}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    type="password"
                    visible={passwordVisible}
                    onTogglePassword={() => setPasswordVisible((prev) => !prev)}
                    required
                  />
                )}
              />
              <Form.Field
                name="confirmPassword"
                children={(field) => (
                  <InputWithLabel
                    apiErrors={apiErrors}
                    field={field}
                    name="confirmPassword"
                    label={t("register.confirmPassword")}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    type="password"
                    visible={passwordVisible}
                    onTogglePassword={() => setPasswordVisible((prev) => !prev)}
                    required
                  />
                )}
              />
            </Stack>
            <Form.Field
              name="dateOfBirth"
              children={(field) => (
                <DOBInput
                  apiErrors={apiErrors}
                  field={field}
                  name="dateOfBirth"
                  label={t("register.dateOfBirth")}
                  value={field.state.value}
                  type="date"
                  required
                />
              )}
            />
            <Form.Subscribe
              selector={(state) => [state.isSubmitting]}
              children={([isSubmitting]) => (
                <Button
                  type="submit"
                  color="success"
                  disabled={isSubmitting || isPending}
                  size={{ xs: "md", sm: "lg" }}
                >
                  {isSubmitting
                    ? t("actions.submitting")
                    : t("actions.createAccount")}
                </Button>
              )}
            />
            <Divider lineColor="muted" textColor="muted">
              {t("onboarding.joinSpace.or")}
            </Divider>
            <Button
              variant="soft"
              size={{ xs: "md", sm: "lg" }}
              startDecorator={<DiscordLogoIcon weight="fill" />}
              onClick={() => {
                const client = isElectron ? "desktop" : "web";
                void app.rest
                  .get<OAuthStart>(`auth/discord/url?client=${client}&verify=1`)
                  .then((start) => {
                    rememberOAuthVerifier(start.state, start.verifier);
                    void openExternalLink(start.url);
                  });
              }}
            >
              {ts("discord.continueWithDiscord")}
            </Button>
            <LegalConsent />
          </Stack>
        </form>
        <Typography
          onClick={() => {
            navigate({ to: "/login" });
          }}
          css={{
            cursor: "pointer"
          }}
          level="body-sm"
          textAlign="center"
        >
          {t("register.hasAccount")}{" "}
          <Typography
            color="info"
            textDecoration="underline"
            variant="plain"
            level="body-sm"
          >
            {t("actions.login")}
          </Typography>
        </Typography>
      </Stack>
    </OnboardingFrame>
  );
}
