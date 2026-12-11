import { useAppStore } from "@hooks/useStores";
import { useCosmeticAnimate } from "./CosmeticMotion";
import {
  type APICosmeticSpec,
  CDNRoutes,
  type Snowflake
} from "@mutualzz/types";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import { REST } from "@stores/REST.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { observer } from "mobx-react-lite";
import { BoxSparkles, CosmeticFill, CosmeticShimmer } from "./CosmeticLayers";

const WASH_HEIGHT = "45%";
const WASH_OPACITY = 0.6;

interface CosmeticProfileEffectProps {
  userId?: Snowflake | null;
  member?: SpaceMember | null;
  specOverride?: APICosmeticSpec | null;
  zIndex?: number;
  onProfilePage?: boolean;
}

export const CosmeticProfileEffect = observer(
  ({
    userId,
    member,
    specOverride,
    zIndex = 5,
    onProfilePage = false
  }: CosmeticProfileEffectProps) => {
    const app = useAppStore();
    const animate = useCosmeticAnimate();

    const resolveSpec = () => {
      if (specOverride !== undefined) return specOverride;
      if (!userId) return null;
      const cosmeticId = resolveEquippedCosmeticId(
        "profileEffect",
        app.users.get(userId)?.equippedCosmetics,
        member?.equippedCosmetics
      );
      return cosmeticId ? (app.cosmetics.get(cosmeticId)?.spec ?? null) : null;
    };

    const spec = resolveSpec();
    if (!spec?.layers.length) return null;
    if (onProfilePage && !spec.showOnProfilePage) return null;

    return (
      <div
        aria-hidden
        css={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          borderRadius: "inherit",
          pointerEvents: "none",
          zIndex
        }}
      >
        {spec.layers.map((layer, index) =>
          layer.type === "fill" ? (
            <div
              key={index}
              css={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: WASH_HEIGHT,
                opacity: WASH_OPACITY,
                maskImage: "linear-gradient(to bottom, black, transparent)"
              }}
            >
              <CosmeticFill layer={layer} animate={animate} />
            </div>
          ) : layer.type === "sparkles" ? (
            <BoxSparkles key={index} layer={layer} animate={animate} />
          ) : layer.type === "shimmer" ? (
            <CosmeticShimmer key={index} layer={layer} animate={animate} />
          ) : layer.type === "image" ? (
            <img
              key={index}
              src={REST.makeCDNUrl(
                CDNRoutes.cosmeticAsset(layer.assetId, animate)
              )}
              alt=""
              draggable={false}
              css={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "auto",
                userSelect: "none"
              }}
            />
          ) : null
        )}
      </div>
    );
  }
);
