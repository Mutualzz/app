import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { Ref } from "react";

export const DEFAULT_BANNER_ASPECT_RATIO = 16 / 9;
const WIDEST_BANNER_ASPECT_RATIO = 4;

export const bannerAspectRatioOf = (image: HTMLImageElement) => {
  if (!image.naturalWidth || !image.naturalHeight) return null;
  return Math.min(
    Math.max(
      image.naturalWidth / image.naturalHeight,
      DEFAULT_BANNER_ASPECT_RATIO
    ),
    WIDEST_BANNER_ASPECT_RATIO
  );
};

export const spaceBannerHeight = (aspectRatio: number) =>
  `calc(100cqw / ${aspectRatio})`;

interface Props {
  space: Space;
  aspectRatio: number;
  onAspectRatioChange: (bannerUrl: string, aspectRatio: number) => void;
  ref?: Ref<HTMLDivElement>;
}

export const SpaceBanner = observer(
  ({ space, aspectRatio, onAspectRatioChange, ref }: Props) => {
    const bannerUrl = space.bannerUrl;
    if (!bannerUrl) return null;

    return (
      <div
        ref={ref}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: spaceBannerHeight(aspectRatio),
          overflow: "hidden",
          willChange: "transform",
          backgroundColor: space.bannerColor ?? undefined
        }}
      >
        <img
          src={bannerUrl}
          alt=""
          draggable={false}
          onLoad={(event) => {
            const aspectRatio = bannerAspectRatioOf(event.currentTarget);
            if (aspectRatio) onAspectRatioChange(bannerUrl, aspectRatio);
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block"
          }}
        />
      </div>
    );
  }
);
