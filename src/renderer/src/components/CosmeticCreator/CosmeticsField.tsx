import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, Snowflake } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import {
  CREATOR_COSMETIC_KINDS,
  type CreatorCosmeticKind
} from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { CosmeticRow } from "./CosmeticRow";
import { useEquippedState } from "./useCosmetics";

const EMPTY_SPEC: APICosmeticSpec = { layers: [] };

const KIND_LABEL_KEYS = {
  decoration: "profile.inspector.appearance.avatarDecoration",
  nameplate: "profile.inspector.appearance.nameplate",
  profileEffect: "profile.inspector.appearance.profileEffect",
  profileFrame: "profile.inspector.appearance.profileFrame"
} as const;

interface EquippedCosmeticRowProps {
  kind: CreatorCosmeticKind;
  spaceId: Snowflake | null;
  onOpen: (kind: CreatorCosmeticKind) => void;
}

const EquippedCosmeticRow = observer(
  ({ kind, spaceId, onOpen }: EquippedCosmeticRowProps) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const equipped = useEquippedState(kind, spaceId);
    const cosmetic = equipped.effectiveId
      ? app.cosmetics.get(equipped.effectiveId)
      : null;

    return (
      <CosmeticRow
        kind={kind}
        name={t(KIND_LABEL_KEYS[kind])}
        detail={cosmetic?.name ?? t(`cosmeticCreator.kindText.${kind}.none`)}
        spec={cosmetic?.spec ?? EMPTY_SPEC}
        selected={false}
        onSelect={() => onOpen(kind)}
      />
    );
  }
);

interface CosmeticsFieldProps {
  spaceId: Snowflake | null;
  onOpen: (kind?: CreatorCosmeticKind) => void;
}

export const CosmeticsField = ({ spaceId, onOpen }: CosmeticsFieldProps) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={1}>
      {CREATOR_COSMETIC_KINDS.map((kind) => (
        <EquippedCosmeticRow
          key={kind}
          kind={kind}
          spaceId={spaceId}
          onOpen={onOpen}
        />
      ))}
      <Button
        size="sm"
        color="neutral"
        onClick={() => onOpen()}
        css={{ alignSelf: "flex-start" }}
      >
        {t("profile.inspector.appearance.openCosmeticCreator")}
      </Button>
    </Stack>
  );
};
