import type { APIChildSafetyIncident } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";

const statusColors = {
  pending: "warning",
  submitted: "success",
  failed: "danger"
} as const;

export const ChildSafetyBadges = ({
  incident
}: {
  incident: APIChildSafetyIncident;
}) => {
  const { t } = useTranslation("staff");

  return (
    <Stack direction="row" spacing={1} flexShrink={0} alignItems="center">
      {incident.isTest && (
        <Typography level="body-xs" fontWeight={700} textColor="muted">
          {t("childSafety.testBadge")}
        </Typography>
      )}
      {incident.legalHold && (
        <Typography level="body-xs" fontWeight={700} color="primary">
          {t("childSafety.legalHoldBadge")}
        </Typography>
      )}
      {incident.purgedAt && (
        <Typography level="body-xs" fontWeight={700} textColor="muted">
          {t("childSafety.purgedBadge")}
        </Typography>
      )}
      <Typography
        level="body-xs"
        fontWeight={700}
        color={statusColors[incident.ncmecStatus]}
        css={{ textTransform: "uppercase" }}
      >
        {t(`childSafety.status.${incident.ncmecStatus}`)}
      </Typography>
    </Stack>
  );
};
