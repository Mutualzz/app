import { IconSlot, Link, Stack, Typography } from "@mutualzz/ui-web";
import { EyeIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  onDismiss: () => void;
}

export const EphemeralFooter = ({ onDismiss }: Props) => {
  const { t } = useTranslation("chat");

  return (
    <Stack direction="row" alignItems="center" spacing={0.75}>
      <IconSlot size={14}>
        <EyeIcon />
      </IconSlot>
      <Typography level="label-xs" textColor="secondary">
        {t("system.ephemeralOnlyYou")}
      </Typography>
      <Link textColor="accent" onClick={onDismiss}>
        {t("system.dismissMessage")}
      </Link>
    </Stack>
  );
};
