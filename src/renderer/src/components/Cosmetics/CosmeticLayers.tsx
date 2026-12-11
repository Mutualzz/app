import {
  cosmeticFlowAnimation,
  cosmeticPulseAnimation,
  cosmeticShiftAnimation,
  cosmeticShimmerAnimation,
  cosmeticTwinkleAnimation
} from "@components/keyframes";
import type {
  CosmeticFillLayer,
  CosmeticShimmerLayer,
  CosmeticSparklesLayer
} from "@mutualzz/types";

const SPARKLE_SHAPE =
  "polygon(50% 0%, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0% 50%, 39% 39%)";
const BOX_SPARKLE_WIDTH_SCALE = 0.5;

export const seededRandom = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

export const fillBackground = (layer: CosmeticFillLayer) => {
  const [firstStop] = layer.stops;
  if (layer.stops.length === 1) return firstStop;
  return `linear-gradient(${layer.angle ?? 90}deg, ${layer.stops.join(", ")})`;
};

const fillLayerCss = (layer: CosmeticFillLayer, animate: boolean) => {
  const { animation } = layer;
  const shifting =
    animate && animation?.type === "shift" && layer.stops.length > 1;
  const pulsing = animate && animation?.type === "pulse";

  return {
    background: fillBackground(layer),
    backgroundSize: shifting ? "300% 300%" : undefined,
    animation: shifting
      ? `${cosmeticShiftAnimation} ${animation.durationMs}ms ease-in-out infinite`
      : pulsing
        ? `${cosmeticPulseAnimation} ${animation.durationMs}ms ease-in-out infinite`
        : undefined
  };
};

export const CosmeticFill = ({
  layer,
  animate
}: {
  layer: CosmeticFillLayer;
  animate: boolean;
}) => {
  const { animation, stops } = layer;
  const flowing = animate && animation?.type === "flow" && stops.length > 1;

  if (!flowing)
    return (
      <div
        css={{
          position: "absolute",
          inset: 0,
          ...fillLayerCss(layer, animate)
        }}
      />
    );

  return (
    <div css={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div
        css={{
          position: "absolute",
          width: "300%",
          height: "300%",
          left: "-100%",
          top: "-100%",
          transform: `rotate(${(layer.angle ?? 90) - 90}deg)`,
          background: `linear-gradient(90deg, ${[...stops, stops[0]].join(", ")})`,
          backgroundSize: "33.3334% 100%",
          animation: `${cosmeticFlowAnimation} ${animation.durationMs}ms linear infinite`
        }}
      />
    </div>
  );
};

export interface SparklePlacement {
  key: number;
  left: number | string;
  top: number | string;
  width: number | string;
  durationMs: number;
  delayMs: number;
}

export const Sparkle = ({
  color,
  placement,
  animate
}: {
  color: string;
  placement: SparklePlacement;
  animate: boolean;
}) => (
  <div
    css={{
      position: "absolute",
      left: placement.left,
      top: placement.top,
      width: placement.width,
      aspectRatio: "1",
      transform: "translate(-50%, -50%)",
      filter: `drop-shadow(0 0 2px ${color})`,
      pointerEvents: "none"
    }}
  >
    <div
      css={{
        width: "100%",
        height: "100%",
        background: color,
        clipPath: SPARKLE_SHAPE,
        animation: animate
          ? `${cosmeticTwinkleAnimation} ${placement.durationMs}ms ease-in-out ${placement.delayMs}ms infinite`
          : undefined
      }}
    />
  </div>
);

export const sparkleTiming = (
  layer: CosmeticSparklesLayer,
  random: () => number
) => {
  const baseDuration = layer.animation?.durationMs ?? 2000;
  const durationMs = Math.round(baseDuration * (0.6 + random() * 0.8));
  return { durationMs, delayMs: -Math.round(random() * durationMs) };
};

export const BoxSparkles = ({
  layer,
  animate
}: {
  layer: CosmeticSparklesLayer;
  animate: boolean;
}) => {
  const random = seededRandom(layer.seed ?? 1);
  const twinkles = animate && layer.animation?.type === "twinkle";

  return (
    <div css={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {Array.from({ length: layer.count }, (_, index) => {
        const left = `${(0.03 + random() * 0.94) * 100}%`;
        const top = `${(0.1 + random() * 0.8) * 100}%`;
        const scale = 0.6 + random() * 0.6;
        return (
          <Sparkle
            key={index}
            color={layer.color}
            animate={twinkles}
            placement={{
              key: index,
              left,
              top,
              width: `${layer.size * BOX_SPARKLE_WIDTH_SCALE * scale * 100}%`,
              ...sparkleTiming(layer, random)
            }}
          />
        );
      })}
    </div>
  );
};

export const CosmeticShimmer = ({
  layer,
  animate
}: {
  layer: CosmeticShimmerLayer;
  animate: boolean;
}) => {
  if (!animate) return null;

  return (
    <div css={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div
        css={{
          position: "absolute",
          inset: 0,
          animation: `${cosmeticShimmerAnimation} ${layer.durationMs}ms ease-in-out infinite`
        }}
      >
        <div
          css={{
            position: "absolute",
            top: "-100%",
            height: "300%",
            left: `${50 - (layer.width * 100) / 2}%`,
            width: `${layer.width * 100}%`,
            transform: `rotate(${layer.angle ?? 20}deg)`,
            background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${layer.color} 70%, transparent), transparent)`
          }}
        />
      </div>
    </div>
  );
};
