import { useTranslation } from "react-i18next";
import { OnboardingStepLayout } from "../OnboardingStepLayout";
import { OnboardingThemePicker } from "../OnboardingThemePicker";

export const LookStep = () => {
  const { t } = useTranslation("settings");

  return (
    <OnboardingStepLayout title={t("onboarding.steps.look.title")}>
      <OnboardingThemePicker />
    </OnboardingStepLayout>
  );
};
