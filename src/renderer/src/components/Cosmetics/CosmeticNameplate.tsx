import { useAppStore } from "@hooks/useStores";
import { useCosmeticMotionAllowed } from "./CosmeticMotion";
import {
  type APICosmeticSpec,
  CDNRoutes,
  type Snowflake
} from "@mutualzz/types";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import { REST } from "@stores/REST.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { BoxSparkles, CosmeticFill, CosmeticShimmer } from "./CosmeticLayers";
import { observer } from "mobx-react-lite";

export const NAMEPLATE_ATTRIBUTE = "data-nameplate";

export const nameplateRowCss = {
  position: "relative",
  isolation: "isolate",
  [`& > :not([${NAMEPLATE_ATTRIBUTE}])`]: { position: "relative" }
} as const;

interface CosmeticNameplateProps {
  userId?: Snowflake | null;
  member?: SpaceMember;
  hovered: boolean;
  active?: boolean;
  specOverride?: APICosmeticSpec | null;
}

export const CosmeticNameplate = observer(
  ({
    userId,
    member,
    hovered,
    active,
    specOverride
  }: CosmeticNameplateProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const motionAllowed = useCosmeticMotionAllowed();

    const resolveSpec = () => {
      if (specOverride !== undefined) return specOverride;
      if (!userId) return null;
      const cosmeticId = resolveEquippedCosmeticId(
        "nameplate",
        app.users.get(userId)?.equippedCosmetics,
        member?.equippedCosmetics
      );
      return cosmeticId ? (app.cosmetics.get(cosmeticId)?.spec ?? null) : null;
    };

    const spec = resolveSpec();
    if (!spec?.layers.length) return null;

    const animate = hovered && motionAllowed;
    const fade =
      theme.type === "dark"
        ? "linear-gradient(90deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.25) 55%, rgba(0, 0, 0, 0) 100%)"
        : "linear-gradient(90deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.3) 55%, rgba(255, 255, 255, 0) 100%)";

    return (
      <div
        {...{ [NAMEPLATE_ATTRIBUTE]: "" }}
        css={{
          position: "absolute",
          inset: 0,
          borderRadius: "inherit",
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 0
        }}
      >
        {spec.layers.map((layer, index) => {
          if (layer.type === "fill")
            return <CosmeticFill key={index} layer={layer} animate={animate} />;
          if (layer.type === "sparkles")
            return <BoxSparkles key={index} layer={layer} animate={animate} />;
          if (layer.type === "shimmer")
            return (
              <CosmeticShimmer key={index} layer={layer} animate={animate} />
            );
          if (layer.type === "image")
            return (
              <img
                key={index}
                src={REST.makeCDNUrl(
                  CDNRoutes.cosmeticAsset(layer.assetId, animate)
                )}
                alt=""
                draggable={false}
                css={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "left center",
                  userSelect: "none"
                }}
              />
            );
          return null;
        })}
        <div css={{ position: "absolute", inset: 0, background: fade }} />
        <div
          css={{
            position: "absolute",
            inset: 0,
            background: mixTransparent(
              typographyColorVar("primary"),
              active ? 14 : 8
            ),
            opacity: active || hovered ? 1 : 0,
            transition: "opacity 120ms ease"
          }}
        />
      </div>
    );
  }
);
