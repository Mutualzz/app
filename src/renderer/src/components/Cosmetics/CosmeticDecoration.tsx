import {
  type APICosmeticSpec,
  CDNRoutes,
  COSMETIC_DECORATION_AVATAR_AREA,
  COSMETIC_IMAGE_SIZES,
  MIN_DECORATION_ART_AVATAR_SIZE,
  type CosmeticAnimation,
  type CosmeticGlowLayer,
  type CosmeticImageLayer,
  type CosmeticOrbitLayer,
  type CosmeticRingLayer,
  type CosmeticSparklesLayer
} from "@mutualzz/types";
import { seededRandom, Sparkle, sparkleTiming } from "./CosmeticLayers";
import { REST } from "@stores/REST.store";
import {
  cosmeticPulseAnimation,
  cosmeticRotateAnimation
} from "@components/keyframes";
import { getPaddedStatusBadgeMask } from "@components/StatusBadge";
import { observer } from "mobx-react-lite";
import { useCosmeticAnimate } from "./CosmeticMotion";
import { useState } from "react";

export interface AvatarCosmeticOverrides {
  decoration?: APICosmeticSpec | null;
  profileEffect?: APICosmeticSpec | null;
  profileFrame?: APICosmeticSpec | null;
}

interface CosmeticDecorationLayersProps {
  spec: APICosmeticSpec;
  size: number;
  radius: string | number;
}

interface CosmeticDecorationRingsProps extends CosmeticDecorationLayersProps {
  badge?: { typing: boolean } | null;
}

export const pulse = (animation: CosmeticAnimation | null | undefined) =>
  animation?.type === "pulse"
    ? `${cosmeticPulseAnimation} ${animation.durationMs}ms ease-in-out infinite`
    : undefined;

export const ringBackground = (layer: CosmeticRingLayer) => {
  const { stops } = layer;
  if (stops.length === 1) return stops[0];

  if (layer.style === "bands") {
    const bandSize = 100 / stops.length;
    const bands = stops.map(
      (stop, index) => `${stop} ${index * bandSize}% ${(index + 1) * bandSize}%`
    );
    return `conic-gradient(from 0deg, ${bands.join(", ")})`;
  }

  return `conic-gradient(from 0deg, ${[...stops, stops[0]].join(", ")})`;
};

const IMAGE_CANVAS_SCALE =
  COSMETIC_IMAGE_SIZES.decoration.width / COSMETIC_DECORATION_AVATAR_AREA;

const showsImageArt = (size: number) => size >= MIN_DECORATION_ART_AVATAR_SIZE;

const DEFAULT_DASHES = 16;
const DASH_FILL = 0.6;
const DECORATION_SPARKLE_SCALE = 1.5;

const orbitDotSize = (layer: CosmeticOrbitLayer, size: number) =>
  Math.max(2, layer.size * size);

const outwardPadding = (spec: APICosmeticSpec, size: number) =>
  Math.max(
    0,
    ...spec.layers.map((layer) => {
      if (layer.type === "ring") return (layer.offset ?? 0) * size;
      if (
        (layer.type === "image" || layer.type === "sparkles") &&
        showsImageArt(size)
      )
        return ((IMAGE_CANVAS_SCALE - 1) / 2) * size;
      if (layer.type === "orbit")
        return (layer.offset ?? 0) * size + orbitDotSize(layer, size) / 2;
      return 0;
    })
  );

export const dashMask = (layer: CosmeticRingLayer) => {
  const segment = 360 / (layer.dashes ?? DEFAULT_DASHES);
  return `repeating-conic-gradient(#000 0deg ${segment * DASH_FILL}deg, transparent ${segment * DASH_FILL}deg ${segment}deg)`;
};

const RingLayer = ({
  layer,
  size,
  radius,
  padding,
  animate
}: {
  layer: CosmeticRingLayer;
  size: number;
  radius: string | number;
  padding: number;
  animate: boolean;
}) => {
  const thickness = Math.max(1, layer.thickness * size);
  const inset = padding - (layer.offset ?? 0) * size;
  const rotates =
    animate && layer.animation?.type === "rotate" && layer.stops.length > 1;

  const ring = (
    <div
      css={{
        position: "absolute",
        inset,
        borderRadius: radius,
        padding: thickness,
        overflow: "hidden",
        pointerEvents: "none",
        mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        maskComposite: "exclude",
        animation: animate ? pulse(layer.animation) : undefined
      }}
    >
      <div
        css={{
          position: "absolute",
          inset: rotates ? "-25%" : 0,
          background: ringBackground(layer),
          animation: rotates
            ? `${cosmeticRotateAnimation} ${layer.animation?.durationMs}ms linear infinite`
            : undefined
        }}
      />
    </div>
  );

  if (layer.style !== "dashed") return ring;

  return (
    <div css={{ position: "absolute", inset: 0, mask: dashMask(layer) }}>
      {ring}
    </div>
  );
};

const ImageLayer = ({
  layer,
  size,
  padding,
  animate
}: {
  layer: CosmeticImageLayer;
  size: number;
  padding: number;
  animate: boolean;
}) => {
  const [naturalWidth, setNaturalWidth] = useState<number | null>(null);
  const scale = naturalWidth
    ? naturalWidth / COSMETIC_DECORATION_AVATAR_AREA
    : 1;

  if (scale > 1 && !showsImageArt(size)) return null;

  const drawnSize = size * scale;
  const offset = padding - (drawnSize - size) / 2;

  return (
    <img
      src={REST.makeCDNUrl(CDNRoutes.cosmeticAsset(layer.assetId, animate))}
      alt=""
      draggable={false}
      onLoad={(event) => setNaturalWidth(event.currentTarget.naturalWidth)}
      css={{
        position: "absolute",
        top: offset,
        left: offset,
        width: drawnSize,
        height: drawnSize,
        opacity: naturalWidth ? 1 : 0,
        pointerEvents: "none",
        userSelect: "none"
      }}
    />
  );
};

const SparklesLayer = ({
  layer,
  size,
  padding,
  animate
}: {
  layer: CosmeticSparklesLayer;
  size: number;
  padding: number;
  animate: boolean;
}) => {
  if (!showsImageArt(size)) return null;

  const random = seededRandom(layer.seed ?? 1);
  const center = padding + size / 2;
  const twinkles = animate && layer.animation?.type === "twinkle";

  return Array.from({ length: layer.count }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const distance = (0.53 + random() * 0.07) * size;
    const scale = 0.6 + random() * 0.6;
    return (
      <Sparkle
        key={index}
        color={layer.color}
        animate={twinkles}
        placement={{
          key: index,
          left: center + Math.cos(angle) * distance,
          top: center + Math.sin(angle) * distance,
          width: layer.size * size * DECORATION_SPARKLE_SCALE * scale,
          ...sparkleTiming(layer, random)
        }}
      />
    );
  });
};

const OrbitLayer = ({
  layer,
  size,
  padding,
  animate
}: {
  layer: CosmeticOrbitLayer;
  size: number;
  padding: number;
  animate: boolean;
}) => {
  const center = padding + size / 2;
  const orbitRadius = (0.5 + (layer.offset ?? 0)) * size;
  const dotSize = orbitDotSize(layer, size);
  const { animation } = layer;

  return (
    <div
      css={{
        position: "absolute",
        left: center,
        top: center,
        width: 0,
        height: 0,
        animation: animate
          ? animation?.type === "rotate"
            ? `${cosmeticRotateAnimation} ${animation.durationMs}ms linear infinite`
            : pulse(animation)
          : undefined
      }}
    >
      {Array.from({ length: layer.count }, (_, index) => {
        const angle = (index / layer.count) * Math.PI * 2;
        return (
          <div
            key={index}
            css={{
              position: "absolute",
              left: Math.cos(angle) * orbitRadius - dotSize / 2,
              top: Math.sin(angle) * orbitRadius - dotSize / 2,
              width: dotSize,
              height: dotSize,
              borderRadius: "50%",
              background: layer.color,
              boxShadow: `0 0 ${dotSize}px ${layer.color}`
            }}
          />
        );
      })}
    </div>
  );
};

const GlowLayer = ({
  layer,
  size,
  radius,
  animate
}: {
  layer: CosmeticGlowLayer;
  size: number;
  radius: string | number;
  animate: boolean;
}) => {
  const blur = layer.blur * size;

  return (
    <div
      css={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        pointerEvents: "none",
        boxShadow: `0 0 ${blur}px ${blur * 0.4}px ${layer.color}`,
        animation: animate ? pulse(layer.animation) : undefined
      }}
    />
  );
};

export const CosmeticDecorationGlow = observer(
  ({ spec, size, radius }: CosmeticDecorationLayersProps) => {
    const animate = useCosmeticAnimate();

    return spec.layers.map((layer, index) =>
      layer.type === "glow" ? (
        <GlowLayer
          key={index}
          layer={layer}
          size={size}
          radius={radius}
          animate={animate}
        />
      ) : null
    );
  }
);

export const CosmeticDecorationRings = observer(
  ({ spec, size, radius, badge }: CosmeticDecorationRingsProps) => {
    const animate = useCosmeticAnimate();

    if (!spec.layers.some((layer) => layer.type !== "glow")) return null;

    const padding = outwardPadding(spec, size);

    return (
      <div
        css={{ position: "absolute", inset: -padding, pointerEvents: "none" }}
        style={
          badge
            ? {
                maskImage: getPaddedStatusBadgeMask(size, badge.typing, padding)
              }
            : undefined
        }
      >
        {spec.layers.map((layer, index) => {
          if (layer.type === "ring")
            return (
              <RingLayer
                key={index}
                layer={layer}
                size={size}
                radius={radius}
                padding={padding}
                animate={animate}
              />
            );
          if (layer.type === "sparkles")
            return (
              <SparklesLayer
                key={index}
                layer={layer}
                size={size}
                padding={padding}
                animate={animate}
              />
            );
          if (layer.type === "orbit")
            return (
              <OrbitLayer
                key={index}
                layer={layer}
                size={size}
                padding={padding}
                animate={animate}
              />
            );
          if (layer.type === "image")
            return (
              <ImageLayer
                key={index}
                layer={layer}
                size={size}
                padding={padding}
                animate={animate}
              />
            );
          return null;
        })}
      </div>
    );
  }
);
