import { Button } from "@components/Button";
import {
  StaffSpaceActionConfirm,
  type StaffSpaceActionMode
} from "@components/Modals/StaffSpaceActionConfirm";
import { StaffSpaceVanityModal } from "@components/Modals/StaffSpaceVanityModal";
import { useModal } from "@contexts/Modal.context";
import { BitField, spaceFlags } from "@mutualzz/bitfield";
import type { APIStaffSpace } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";

interface Props {
  space: APIStaffSpace;
  onUpdated: (space: APIStaffSpace) => void;
  onDeleted: () => void;
}

export const StaffSpaceActionsSection = ({
  space,
  onUpdated,
  onDeleted
}: Props) => {
  const { openModal } = useModal();
  const { t } = useTranslation("staff");
  const isLockedDown = BitField.fromString(
    spaceFlags,
    space.flags.toString()
  ).has("Lockdown");

  const openConfirm = (mode: StaffSpaceActionMode) =>
    openModal(
      `staff-space-${mode}-${space.id}`,
      <StaffSpaceActionConfirm
        space={space}
        mode={mode}
        onUpdated={onUpdated}
        onDeleted={onDeleted}
      />
    );

  return (
    <Stack direction="row" spacing={1} flexWrap="wrap">
      {isLockedDown ? (
        <Button
          color="success"
          variant="soft"
          onClick={() => openConfirm("lift")}
        >
          {t("space.actions.liftLockdown")}
        </Button>
      ) : (
        <Button
          color="warning"
          variant="soft"
          onClick={() => openConfirm("lockdown")}
        >
          {t("report.actions.lockDownSpace")}
        </Button>
      )}
      <Button
        variant="soft"
        onClick={() =>
          openModal(
            `staff-space-vanity-${space.id}`,
            <StaffSpaceVanityModal space={space} onUpdated={onUpdated} />
          )
        }
      >
        {t("space.actions.changeVanity")}
      </Button>
      <Button
        color="danger"
        variant="soft"
        onClick={() => openConfirm("delete")}
      >
        {t("report.actions.shutDownSpace")}
      </Button>
    </Stack>
  );
};
