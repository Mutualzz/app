import {
  type APICosmeticSpec,
  CDNRoutes,
  COSMETIC_FRAME_DEFAULT_CARD_RADIUS,
  COSMETIC_FRAME_IMAGE_OUTSET,
  COSMETIC_FRAME_IMAGE_SCALE,
  COSMETIC_FRAME_IMAGE_SLICE,
  COSMETIC_FRAME_UNIT,
  type CosmeticGlowLayer,
  type CosmeticImageLayer,
  type CosmeticLayer,
  type CosmeticOrbitLayer,
  type CosmeticRingLayer,
  type CosmeticShimmerLayer,
  type CosmeticSparklesLayer
} from "@mutualzz/types";
import {
  cosmeticOrbitPathAnimation,
  cosmeticRotateAnimation
} from "@components/keyframes";
import { observer } from "mobx-react-lite";
import { useCosmeticAnimate } from "./CosmeticMotion";
import { REST } from "@stores/REST.store";
import type { ReactNode } from "react";
import { dashMask, pulse, ringBackground } from "./CosmeticDecoration";
import {
  CosmeticShimmer,
  seededRandom,
  Sparkle,
  sparkleTiming
} from "./CosmeticLayers";

const FRAME_SPARKLE_SCALE = 1.5;
const FRAME_SPARKLE_MAX_GROWTH = 1.2;
const FRAME_SPARKLE_JITTER = 0.5;
const FRAME_GLOW_SPREAD = 0.4;
const FRAME_SHIMMER_MIN_BAND = 0.04;

export const frameCardRadius = (spec: APICosmeticSpec | null | undefined) =>
  spec?.cardRadius ?? COSMETIC_FRAME_DEFAULT_CARD_RADIUS;

const orbitDotSize = (layer: CosmeticOrbitLayer, unit: number) =>
  Math.max(2, layer.size * unit);

const outwardOffset = (offset: number | null | undefined, unit: number) =>
  Math.max(0, offset ?? 0) * unit;

const ringThickness = (layer: CosmeticRingLayer, unit: number) =>
  Math.max(1, layer.thickness * unit);

const orbitOutset = (layer: CosmeticOrbitLayer, unit: number) =>
  outwardOffset(layer.offset, unit) + orbitDotSize(layer, unit) / 2;

const maxSparkleWidth = (layer: CosmeticSparklesLayer, unit: number) =>
  layer.size * unit * FRAME_SPARKLE_SCALE * FRAME_SPARKLE_MAX_GROWTH;

const imageOutset = (unit: number) =>
  COSMETIC_FRAME_IMAGE_OUTSET *
  COSMETIC_FRAME_IMAGE_SCALE *
  (unit / COSMETIC_FRAME_UNIT);

const layerReach = (layer: CosmeticLayer, unit: number) => {
  if (layer.type === "ring")
    return outwardOffset(layer.offset, unit) + ringThickness(layer, unit);
  if (layer.type === "glow") return layer.blur * unit * (1 + FRAME_GLOW_SPREAD);
  if (layer.type === "orbit")
    return orbitOutset(layer, unit) + orbitDotSize(layer, unit) / 2;
  if (layer.type === "sparkles")
    return (
      maxSparkleWidth(layer, unit) + layer.size * unit * FRAME_SPARKLE_JITTER
    );
  if (layer.type === "image") return imageOutset(unit);
  return 0;
};

export const frameReach = (spec: APICosmeticSpec, unit: number) =>
  Math.ceil(
    Math.max(0, ...spec.layers.map((layer) => layerReach(layer, unit)))
  );

interface FrameLayerProps<Layer> {
  layer: Layer;
  unit: number;
  cardRadius: number;
  animate: boolean;
}

const RingLayer = ({
  layer,
  unit,
  cardRadius,
  animate
}: FrameLayerProps<CosmeticRingLayer>) => {
  const thickness = ringThickness(layer, unit);
  const outset = outwardOffset(layer.offset, unit) + thickness;
  const rotates =
    animate && layer.animation?.type === "rotate" && layer.stops.length > 1;

  const ring = (
    <div
      css={{
        position: "absolute",
        inset: -outset,
        borderRadius: Math.max(0, cardRadius + outset),
        padding: thickness,
        overflow: "hidden",
        mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        maskComposite: "exclude",
        animation: animate ? pulse(layer.animation) : undefined
      }}
    >
      <div
        css={
          rotates
            ? {
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "400%",
                aspectRatio: "1",
                marginLeft: "-200%",
                marginTop: "-200%",
                background: ringBackground(layer),
                animation: `${cosmeticRotateAnimation} ${layer.animation?.durationMs}ms linear infinite`
              }
            : {
                position: "absolute",
                inset: 0,
                background: ringBackground(layer)
              }
        }
      />
    </div>
  );

  if (layer.style !== "dashed") return ring;

  return (
    <div
      css={{
        position: "absolute",
        inset: -outset,
        mask: dashMask(layer)
      }}
    >
      <div css={{ position: "absolute", inset: outset }}>{ring}</div>
    </div>
  );
};

const GlowLayer = ({
  layer,
  unit,
  cardRadius,
  animate
}: FrameLayerProps<CosmeticGlowLayer>) => {
  const blur = layer.blur * unit;

  return (
    <div
      css={{
        position: "absolute",
        inset: 0,
        borderRadius: cardRadius,
        boxShadow: `0 0 ${blur}px ${blur * FRAME_GLOW_SPREAD}px ${layer.color}`,
        animation: animate ? pulse(layer.animation) : undefined
      }}
    />
  );
};

const OrbitLayer = ({
  layer,
  unit,
  cardRadius,
  animate
}: FrameLayerProps<CosmeticOrbitLayer>) => {
  const outset = orbitOutset(layer, unit);
  const dotSize = orbitDotSize(layer, unit);
  const { animation } = layer;
  const rotates = animate && animation?.type === "rotate";
  const pathRadius = Math.max(0, cardRadius + outset);

  return (
    <div
      css={{
        position: "absolute",
        inset: -outset,
        animation: animate && !rotates ? pulse(animation) : undefined
      }}
    >
      {Array.from({ length: layer.count }, (_, index) => {
        const progress = index / layer.count;
        return (
          <div
            key={index}
            css={{
              position: "absolute",
              left: 0,
              top: 0,
              width: dotSize,
              height: dotSize,
              borderRadius: "50%",
              background: layer.color,
              boxShadow: `0 0 ${dotSize}px ${layer.color}`,
              offsetPath: `inset(0 round ${pathRadius}px)`,
              offsetRotate: "0deg",
              offsetDistance: `${progress * 100}%`,
              animation: rotates
                ? `${cosmeticOrbitPathAnimation} ${animation.durationMs}ms linear ${-progress * animation.durationMs}ms infinite`
                : undefined
            }}
          />
        );
      })}
    </div>
  );
};

const SparklesLayer = ({
  layer,
  unit,
  animate
}: FrameLayerProps<CosmeticSparklesLayer>) => {
  const random = seededRandom(layer.seed ?? 1);
  const twinkles = animate && layer.animation?.type === "twinkle";
  const jitter = layer.size * unit * FRAME_SPARKLE_JITTER;

  return Array.from({ length: layer.count }, (_, index) => {
    const side = Math.floor(random() * 4);
    const along = `${random() * 100}%`;
    const scale = 0.6 + random() * 0.6;
    const width = layer.size * unit * FRAME_SPARKLE_SCALE * scale;
    const shift = width / 2 + random() * jitter;
    const onVerticalSide = side === 1 || side === 3;
    const edge = side === 1 || side === 2 ? `calc(100% + ${shift}px)` : -shift;

    return (
      <Sparkle
        key={index}
        color={layer.color}
        animate={twinkles}
        placement={{
          key: index,
          left: onVerticalSide ? edge : along,
          top: onVerticalSide ? along : edge,
          width,
          ...sparkleTiming(layer, random)
        }}
      />
    );
  });
};

const ImageLayer = ({
  layer,
  unit,
  animate
}: FrameLayerProps<CosmeticImageLayer>) => {
  const sizeScale = unit / COSMETIC_FRAME_UNIT;
  const url = REST.makeCDNUrl(CDNRoutes.cosmeticAsset(layer.assetId, animate));

  return (
    <div
      css={{
        position: "absolute",
        inset: -imageOutset(unit),
        boxSizing: "border-box",
        borderStyle: "solid",
        borderColor: "transparent",
        borderWidth:
          COSMETIC_FRAME_IMAGE_SLICE * COSMETIC_FRAME_IMAGE_SCALE * sizeScale,
        borderImageSource: `url("${url}")`,
        borderImageSlice: COSMETIC_FRAME_IMAGE_SLICE,
        borderImageRepeat: "round"
      }}
    />
  );
};

const ShimmerLayer = ({
  layer,
  cardRadius,
  animate,
  outerBand
}: Omit<FrameLayerProps<CosmeticShimmerLayer>, "unit"> & {
  outerBand: number;
}) => (
  <div
    css={{
      position: "absolute",
      inset: -outerBand,
      borderRadius: cardRadius + outerBand,
      padding: outerBand,
      mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
      maskComposite: "exclude"
    }}
  >
    <CosmeticShimmer layer={layer} animate={animate} />
  </div>
);

interface CosmeticProfileFrameProps {
  spec: APICosmeticSpec | null | undefined;
  unit?: number;
  children: ReactNode;
}

export const CosmeticProfileFrame = observer(
  ({
    spec,
    unit = COSMETIC_FRAME_UNIT,
    children
  }: CosmeticProfileFrameProps) => {
    const animate = useCosmeticAnimate();

    if (!spec?.layers.length) return children;

    const reach = frameReach(spec, unit);
    const cardRadius = frameCardRadius(spec) * (unit / COSMETIC_FRAME_UNIT);
    const shimmerBand = Math.max(
      FRAME_SHIMMER_MIN_BAND * unit,
      ...spec.layers.map((layer) =>
        layer.type === "shimmer" || layer.type === "glow"
          ? 0
          : layerReach(layer, unit)
      )
    );

    const layerBox = (layers: ReactNode) => (
      <div
        aria-hidden
        css={{
          position: "absolute",
          inset: reach,
          borderRadius: cardRadius,
          pointerEvents: "none"
        }}
      >
        {layers}
      </div>
    );

    return (
      <div css={{ position: "relative", padding: reach, width: "fit-content" }}>
        {layerBox(
          spec.layers.map((layer, index) =>
            layer.type === "glow" ? (
              <GlowLayer
                key={index}
                layer={layer}
                unit={unit}
                cardRadius={cardRadius}
                animate={animate}
              />
            ) : null
          )
        )}
        {children}
        {layerBox(
          spec.layers.map((layer, index) => {
            const props = { unit, cardRadius, animate };
            if (layer.type === "ring")
              return <RingLayer key={index} layer={layer} {...props} />;
            if (layer.type === "orbit")
              return <OrbitLayer key={index} layer={layer} {...props} />;
            if (layer.type === "sparkles")
              return <SparklesLayer key={index} layer={layer} {...props} />;
            if (layer.type === "image")
              return <ImageLayer key={index} layer={layer} {...props} />;
            if (layer.type === "shimmer")
              return (
                <ShimmerLayer
                  key={index}
                  layer={layer}
                  outerBand={shimmerBand}
                  {...props}
                />
              );
            return null;
          })
        )}
      </div>
    );
  }
);
