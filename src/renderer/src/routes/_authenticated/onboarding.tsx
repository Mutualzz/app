import { AnimatedStack } from "@components/Animated/AnimatedStack";
import { Button } from "@components/Button";
import { OnboardingContext } from "@components/Onboarding/Onboarding.context";
import { OnboardingExit } from "@components/Onboarding/OnboardingExit";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import {
  PROFILE_NUDGE_MODAL_ID,
  ProfileNudge
} from "@components/Onboarding/ProfileNudge";
import { setProfileNudgePending } from "@components/Onboarding/profileNudgeState";
import { useModal } from "@contexts/Modal.context";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@hooks/useStores";
import { ONBOARDING_STEPS, type OnboardingStep } from "@mutualzz/types";
import { LookStep } from "@renderer/components/Onboarding/steps/LookStep";
import { PrivacyStep } from "@renderer/components/Onboarding/steps/PrivacyStep";
import { ProfileStep } from "@renderer/components/Onboarding/steps/ProfileStep";
import { SpacesStep } from "@renderer/components/Onboarding/steps/SpacesStep";
import { VerifyStep } from "@renderer/components/Onboarding/steps/VerifyStep";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { AnimatePresence } from "motion/react";
import { type ComponentType, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const Route = createFileRoute("/_authenticated/onboarding")({
  component: observer(OnboardingPage),
  validateSearch: (search: Record<string, unknown>): { again?: boolean } =>
    search.again === true ? { again: true } : {}
});

const stepComponents: Record<OnboardingStep, ComponentType> = {
  verify: VerifyStep,
  profile: ProfileStep,
  look: LookStep,
  spaces: SpacesStep,
  privacy: PrivacyStep
};

const stepWidths: Partial<Record<OnboardingStep, number>> = {
  profile: 960,
  look: 760,
  spaces: 760
};

function OnboardingPage() {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const prefersReducedMotion = usePrefersReducedMotion();
  const { again } = Route.useSearch();
  const [isRerun] = useState(() => !!again && !app.needsOnboarding);
  const [isRerunDone, setIsRerunDone] = useState(false);
  const [steps] = useState(() =>
    ONBOARDING_STEPS.filter(
      (step) => step !== "verify" || !app.account?.flags.has("Verified")
    )
  );
  const [stepIndex, setStepIndex] = useState(() =>
    Math.max(
      0,
      steps.findIndex((step) => step === app.settings?.onboardingStep)
    )
  );
  const [direction, setDirection] = useState(1);
  const [isMoving, setIsMoving] = useState(false);
  const { openModal, isModalOpen } = useModal();

  const nudgeProfileSetup = async () => {
    const userId = app.account?.id;
    const profile = userId
      ? await app.profiles.resolve(userId, true).catch(() => undefined)
      : undefined;
    if (!profile || profile.configured || isModalOpen(PROFILE_NUDGE_MODAL_ID)) {
      setProfileNudgePending(false);
      return;
    }

    openModal(PROFILE_NUDGE_MODAL_ID, <ProfileNudge />);
  };

  useEffect(() => {
    if (isRerun) app.spaces.unsetActive();
  }, [app, isRerun]);

  if (isRerunDone) return <Navigate to="/app" replace />;
  if (!app.needsOnboarding && !isRerun) return <OnboardingExit />;

  const moveTo = async (nextStep: OnboardingStep | null) => {
    if (isMoving) return;

    if (!isRerun) {
      const isFinishing = nextStep === null;
      if (isFinishing) setProfileNudgePending(true);
      setIsMoving(true);
      const saved = await app.gateway.updateOnboarding(nextStep);
      setIsMoving(false);

      if (!saved) {
        if (isFinishing) setProfileNudgePending(false);
        toast.error(t("onboarding.saveFailed"), {
          toastId: "onboarding-save-failed"
        });
        return;
      }
    }
    if (!nextStep) {
      setIsRerunDone(isRerun);
      if (!isRerun) void nudgeProfileSetup();
      return;
    }

    const nextIndex = steps.indexOf(nextStep);
    setDirection(nextIndex > stepIndex ? 1 : -1);
    setStepIndex(nextIndex);
  };

  const currentStep = steps[stepIndex];
  const StepComponent = stepComponents[currentStep];

  return (
    <OnboardingContext.Provider
      value={{
        isFirstStep: stepIndex === 0,
        isLastStep: stepIndex === steps.length - 1,
        isMoving,
        goBack: () => void moveTo(steps[stepIndex - 1]),
        goNext: () => void moveTo(steps[stepIndex + 1] ?? null)
      }}
    >
      <OnboardingFrame
        scrollable={false}
        width={stepWidths[currentStep] ?? 640}
        header={
          <OnboardingProgress
            steps={isRerun ? steps : ["account", ...steps]}
            current={currentStep}
          />
        }
        footer={
          <Button
            size="sm"
            variant="plain"
            disabled={isMoving}
            css={{ flexShrink: 0 }}
            onClick={() => void moveTo(null)}
          >
            {isRerun ? t("common:close") : t("onboarding.finishLater")}
          </Button>
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          <AnimatedStack
            key={currentStep}
            direction="column"
            minHeight={0}
            initial={{
              opacity: 0,
              x: prefersReducedMotion ? 0 : direction * 24
            }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
          >
            <StepComponent />
          </AnimatedStack>
        </AnimatePresence>
      </OnboardingFrame>
    </OnboardingContext.Provider>
  );
}
