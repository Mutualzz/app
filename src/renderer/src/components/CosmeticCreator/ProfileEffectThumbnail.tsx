import { CosmeticProfileEffect } from "@components/Cosmetics/CosmeticProfileEffect";
import type { APICosmeticSpec } from "@mutualzz/types";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";

interface ProfileEffectThumbnailProps {
  spec: APICosmeticSpec | null;
  width: number;
  height: number;
}

export const ProfileEffectThumbnail = ({
  spec,
  width,
  height
}: ProfileEffectThumbnailProps) => (
  <div
    css={{
      position: "relative",
      flexShrink: 0,
      width,
      height,
      borderRadius: 6,
      overflow: "hidden",
      border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
      background: mixTransparent(typographyColorVar("primary"), 6)
    }}
  >
    <CosmeticProfileEffect specOverride={spec} zIndex={0} />
  </div>
);
