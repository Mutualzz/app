import {
  CosmeticProfileFrame,
  frameCardRadius
} from "@components/Cosmetics/CosmeticFrame";
import { type APICosmeticSpec, COSMETIC_FRAME_UNIT } from "@mutualzz/types";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";

const THUMBNAIL_UNIT = 14;
const MINI_CARD_WIDTH = 22;
const MINI_CARD_HEIGHT = 28;

interface ProfileFrameThumbnailProps {
  spec: APICosmeticSpec | null;
  width: number;
  height: number;
}

export const ProfileFrameThumbnail = ({
  spec,
  width,
  height
}: ProfileFrameThumbnailProps) => (
  <div
    css={{
      position: "relative",
      flexShrink: 0,
      width,
      height,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 6,
      overflow: "hidden",
      border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
      background: mixTransparent(typographyColorVar("primary"), 6)
    }}
  >
    <CosmeticProfileFrame spec={spec} unit={THUMBNAIL_UNIT}>
      <div
        css={{
          position: "relative",
          width: MINI_CARD_WIDTH,
          height: MINI_CARD_HEIGHT,
          borderRadius:
            frameCardRadius(spec) * (THUMBNAIL_UNIT / COSMETIC_FRAME_UNIT),
          background: mixTransparent(typographyColorVar("primary"), 14)
        }}
      />
    </CosmeticProfileFrame>
  </div>
);
