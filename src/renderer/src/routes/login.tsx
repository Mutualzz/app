import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import {
  Divider,
  Input,
  type InputProps,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { emailRegex } from "@mutualzz/validators";
import { DiscordLogoIcon } from "@phosphor-icons/react";
import { seo } from "@seo";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { Link } from "@components/Link";
import i18n from "../i18n";
import { useModal } from "@contexts/Modal.context";
import { SuccessForgotSent } from "@components/Modals/SuccessForgotSent";
import { isElectron, openExternalLink } from "@utils/index";
import { Button } from "@renderer/components/Button";
import {
  type OAuthStart,
  rememberOAuthVerifier
} from "@renderer/utils/oauthVerifier";

export const Route = createFileRoute("/login")({
  component: observer(Login),
  head: () => ({
    meta: [
      ...seo({
        title: i18n.t("seo.loginTitle", { ns: "auth" })
      })
    ]
  })
});

const InputWithLabel = ({
  label,
  apiError,
  ...props
}: InputProps & {
  label: string;
  apiError?: string | null;
}) => (
  <Stack
    direction="column"
    spacing={{ xs: 0.5, sm: 0.75, md: 0.875 }}
    width="100%"
  >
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
      size={{ xs: "md", sm: "lg", md: "lg" }}
      {...props}
      autoComplete="off"
      autoCapitalize="off"
    />
    {apiError && (
      <Typography variant="plain" color="danger" level="body-sm">
        {apiError}
      </Typography>
    )}
  </Stack>
);

function Login() {
  const { t } = useTranslation("auth");
  const { t: ts } = useTranslation("settings");
  const navigate = useNavigate();
  const app = useAppStore();
  const { openModal } = useModal();
  const [error, setError] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const { mutate: login, isPending } = useMutation({
    mutationFn: async (values: any) => {
      const requestBody: Record<string, string | undefined> = {
        password: values.password
      };

      if (emailRegex.test(values.usernameOrEmail))
        requestBody.email = values.usernameOrEmail;
      else requestBody.username = values.usernameOrEmail;

      return app.rest.post<{ token: string; deletionCancelled?: boolean }, any>(
        "auth/login",
        requestBody
      );
    },
    onSuccess: ({ token, deletionCancelled }) => {
      app.setToken(token);
      if (deletionCancelled) toast.success(t("login.deletionCancelled"));
    },
    onError: (error: HttpException) => {
      setError(error.message);
    }
  });

  const { mutate: forgotPassword, isPending: forgettingPassword } = useMutation(
    {
      mutationKey: ["forgot-password"],
      mutationFn: (value: string) => {
        const requestBody: Record<string, string | undefined> = {};

        if (emailRegex.test(value)) requestBody.email = value;
        else requestBody.username = value;

        return app.rest.post("auth/forgot-password", requestBody);
      },
      onSuccess: () => {
        openModal("forgot-password-success", <SuccessForgotSent />);
      },
      onError: (err: HttpException) => {
        setForgotError(err.message);
      }
    }
  );

  const Form = useForm({
    defaultValues: {
      usernameOrEmail: "",
      password: ""
    },
    onSubmit: ({ value }) => {
      login(value);
    }
  });

  if (app.token) return <Navigate to="/app" replace />;

  const space = app.joiningSpace;

  return (
    <OnboardingFrame width={480} footer={<LanguageSelect />}>
      <Stack direction="column" spacing={6} alignItems="center">
        <Stack direction="column" spacing={3} width="100%">
          <OnboardingHeading title={t("login.title")} />
          {space && (
            <Stack
              direction="row"
              justifyContent="center"
              alignItems="center"
              spacing={3}
            >
              <Typography level="body-sm" color="primary" textAlign="center">
                {t("login.inviteContext")}{" "}
              </Typography>
              <Stack alignItems="center" spacing={1}>
                <SpaceIcon size={36} space={space} />
                <Typography level="body-sm" textAlign="center">
                  {space.name}
                </Typography>
              </Stack>
            </Stack>
          )}
        </Stack>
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
              name="usernameOrEmail"
              children={(field) => (
                <Stack direction="column" spacing={0.5}>
                  <InputWithLabel
                    type="text"
                    label={t("login.usernameOrEmail")}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    required
                  />
                  {forgotError && (
                    <Typography variant="plain" color="danger" level="body-sm">
                      {forgotError}
                    </Typography>
                  )}
                </Stack>
              )}
            />
            <Form.Field
              name="password"
              children={(field) => (
                <Stack direction="column" spacing={0.5}>
                  <InputWithLabel
                    label={t("login.password")}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    apiError={error}
                    type="password"
                    required
                  />
                  <Link
                    variant="plain"
                    color="info"
                    level="body-sm"
                    disabled={forgettingPassword}
                    css={{
                      marginRight: "auto"
                    }}
                    onClick={() => {
                      const usernameOrEmail =
                        Form.getFieldValue("usernameOrEmail");

                      if (!usernameOrEmail) {
                        setForgotError(t("forgotPassword.usernameRequired"));
                        return;
                      }

                      forgotPassword(usernameOrEmail);
                    }}
                  >
                    {t("login.forgotPassword")}
                  </Link>
                </Stack>
              )}
            />
            <Form.Subscribe
              selector={(state) => [state.isSubmitting]}
              children={([isSubmitting]) => (
                <Button
                  color="success"
                  type="submit"
                  size={{ xs: "md", sm: "lg", md: "lg" }}
                  disabled={isSubmitting || isPending}
                >
                  {isSubmitting ? t("actions.submitting") : t("actions.login")}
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
          </Stack>
        </form>
        <Typography
          onClick={() => {
            navigate({ to: "/register" });
          }}
          css={{
            cursor: "pointer"
          }}
          level="body-sm"
          textAlign="center"
        >
          {t("login.noAccount")}{" "}
          <Typography
            color="info"
            textDecoration="underline"
            variant="plain"
            level="body-sm"
          >
            {t("actions.register")}
          </Typography>
        </Typography>
      </Stack>
    </OnboardingFrame>
  );
}
