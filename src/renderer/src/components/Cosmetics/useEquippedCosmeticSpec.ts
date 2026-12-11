import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, CosmeticKind, Snowflake } from "@mutualzz/types";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";

export const useEquippedCosmeticSpec = (
  kind: CosmeticKind,
  userId: Snowflake | null | undefined,
  member?: SpaceMember | null,
  specOverride?: APICosmeticSpec | null
) => {
  const app = useAppStore();

  if (specOverride !== undefined) return specOverride;
  if (!userId) return null;

  const cosmeticId = resolveEquippedCosmeticId(
    kind,
    app.users.get(userId)?.equippedCosmetics,
    member?.equippedCosmetics
  );
  return cosmeticId ? (app.cosmetics.get(cosmeticId)?.spec ?? null) : null;
};
