import { Button } from "@components/Button";
import { useModal } from "@contexts/Modal.context";
import { Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { QUICK_SWITCHER_MODAL_ID, QuickSwitcher } from "./QuickSwitcher";

export const QuickSwitcherButton = () => {
  const { openModal } = useModal();
  const { t } = useTranslation("common");

  return (
    <Button
      fullWidth
      size="sm"
      variant="soft"
      color="neutral"
      shape={8}
      padding={6}
      horizontalAlign="left"
      startDecorator={<MagnifyingGlassIcon weight="bold" />}
      onClick={() => openModal(QUICK_SWITCHER_MODAL_ID, <QuickSwitcher />)}
    >
      <Typography
        level="body-xs"
        textColor="muted"
        overflow="hidden"
        textOverflow="ellipsis"
        whiteSpace="nowrap"
      >
        {t("quickSwitcher.findOrStart")}
      </Typography>
    </Button>
  );
};
