import type { OnboardingStep } from "@mutualzz/types";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";

export type OnboardingProgressStep = "account" | OnboardingStep;

interface OnboardingProgressProps {
  steps: OnboardingProgressStep[];
  current: OnboardingProgressStep;
}

export const OnboardingProgress = ({
  steps,
  current
}: OnboardingProgressProps) => {
  const { t } = useTranslation("settings");
  const currentIndex = steps.indexOf(current);

  return (
    <div
      role="list"
      aria-label={t("onboarding.progress", {
        current: currentIndex + 1,
        total: steps.length
      })}
      css={(theme) => ({
        display: "flex",
        justifyContent: "space-between",
        gap: theme.spacing(4),
        overflowX: "auto",
        scrollbarWidth: "none",
        whiteSpace: "nowrap",
        fontSize: 14
      })}
    >
      {steps.map((step, index) => {
        const isCurrent = index === currentIndex;

        return (
          <div
            key={step}
            role="listitem"
            aria-current={isCurrent ? "step" : undefined}
            css={(theme) => ({
              paddingBottom: theme.spacing(1),
              borderBottom: `2px solid ${isCurrent ? themeColorVar("primary") : "transparent"}`,
              fontWeight: isCurrent ? 700 : 500,
              color:
                index <= currentIndex
                  ? typographyColorVar("primary")
                  : mixTransparent(typographyColorVar("primary"), 45)
            })}
          >
            {t(`onboarding.steps.${step}.title`)}
          </div>
        );
      })}
    </div>
  );
};
