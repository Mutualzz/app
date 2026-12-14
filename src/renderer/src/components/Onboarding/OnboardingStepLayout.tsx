import { Button } from "@components/Button";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  type FormEvent,
  type PropsWithChildren,
  useEffect,
  useRef,
  useState
} from "react";
import { useTranslation } from "react-i18next";
import { useOnboarding } from "./Onboarding.context";

interface OnboardingStepLayoutProps extends PropsWithChildren {
  title: string;
  description?: string;
  canSave?: boolean;
  onSave?: () => Promise<boolean>;
}

export const OnboardingStepLayout = ({
  title,
  description,
  canSave = true,
  onSave,
  children
}: OnboardingStepLayoutProps) => {
  const { t } = useTranslation("settings");
  const { isFirstStep, isLastStep, isMoving, goBack, goNext } = useOnboarding();
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const isBusy = isSaving || isMoving;

  useEffect(() => {
    formRef.current?.focus();
  }, []);

  const handleNext = async () => {
    if (isBusy || !canSave) return;

    if (onSave) {
      setIsSaving(true);
      const saved = await onSave().catch(() => false);
      setIsSaving(false);
      if (!saved) return;
    }

    goNext();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void handleNext();
  };

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      aria-label={title}
      onSubmit={handleSubmit}
      css={{
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        outline: "none"
      }}
    >
      <Stack direction="column" spacing={6} minHeight={0}>
        {description && (
          <Typography level="body-md" css={{ flexShrink: 0 }}>
            {description}
          </Typography>
        )}

        {children && (
          <div
            css={(theme) => ({
              minHeight: 0,
              margin: `0 calc(${theme.spacing(3)} * -1)`,
              padding: `${theme.spacing(1)} ${theme.spacing(3)}`,
              overflowY: "auto"
            })}
          >
            {children}
          </div>
        )}

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexShrink={0}
        >
          {isFirstStep ? (
            <span />
          ) : (
            <Button variant="plain" disabled={isBusy} onClick={goBack}>
              {t("common:back")}
            </Button>
          )}
          <Stack direction="row" spacing={1.5}>
            <Button variant="plain" disabled={isBusy} onClick={goNext}>
              {t("onboarding.skip")}
            </Button>
            <Button
              color="primary"
              variant="solid"
              loading={isBusy}
              disabled={isBusy || !canSave}
              type="submit"
            >
              {isLastStep ? t("common:finish") : t("onboarding.next")}
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </form>
  );
};
