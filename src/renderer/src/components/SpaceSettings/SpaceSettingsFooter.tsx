import { Button } from "@components/Button";
import { SpaceActionConfirm } from "@components/Modals/SpaceActionConfirm";
import { useModal } from "@contexts/Modal.context";
import { TrashIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

export const SpaceSettingsFooter = ({ space }: Props) => {
  const { t } = useTranslation("space");
  const { openModal } = useModal();

  return (
    <Button
      color="danger"
      variant="plain"
      startDecorator={<TrashIcon weight="fill" />}
      horizontalAlign="left"
      onClick={() =>
        openModal(
          "delete-space-confirm",
          <SpaceActionConfirm space={space} action="delete" />
        )
      }
    >
      {t("actions.deleteSpace")}
    </Button>
  );
};
