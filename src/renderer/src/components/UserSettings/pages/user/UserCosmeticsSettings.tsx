import { CosmeticsField } from "@components/CosmeticCreator/CosmeticsField";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { CreatorCosmeticKind } from "@stores/CosmeticCreator.store";
import { useNavigate } from "@tanstack/react-router";

export const UserCosmeticsSettings = () => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { closeModal } = useModal();

  const openCosmeticCreator = (kind?: CreatorCosmeticKind) => {
    app.cosmeticCreator.setSpaceId(null);
    if (kind) app.cosmeticCreator.setKind(kind);
    closeModal();
    navigate({ to: "/cosmetic-creator" });
  };

  return (
    <SettingsCard>
      <CosmeticsField spaceId={null} onOpen={openCosmeticCreator} />
    </SettingsCard>
  );
};
