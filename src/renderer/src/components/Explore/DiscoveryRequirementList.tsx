import type { APISpaceDiscoveryRequirement } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  requirements: APISpaceDiscoveryRequirement[];
}

export const DiscoveryRequirementList = ({ requirements }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();

  return (
    <Stack direction="column" spacing={1}>
      {requirements.map((requirement) => {
        const RequirementIcon = requirement.met ? CheckCircleIcon : XCircleIcon;
        const showProgress =
          !requirement.met &&
          requirement.current != null &&
          requirement.required != null;

        return (
          <Stack
            key={requirement.key}
            direction="row"
            alignItems="center"
            spacing={1}
          >
            <RequirementIcon
              size={18}
              weight="fill"
              color={
                requirement.met ? theme.colors.success : theme.colors.danger
              }
              css={{ flexShrink: 0 }}
            />
            <Typography level="body-sm">
              {t(`discovery.requirements.${requirement.key}`, {
                count: requirement.required ?? 0
              })}
            </Typography>
            {showProgress && (
              <Typography level="body-sm" textColor="muted">
                {t("discovery.progress", {
                  current: requirement.current,
                  required: requirement.required
                })}
              </Typography>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
};
