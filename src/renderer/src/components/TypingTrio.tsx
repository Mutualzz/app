import type { Keyframes } from "@emotion/react";
import type { APITypingEmojis, TypingEmojiAnimation } from "@mutualzz/types";
import {
  typingDotAnimation,
  typingJellyAnimation,
  typingPulseAnimation,
  typingShimmerAnimation,
  typingSpinAnimation,
  typingWaveAnimation
} from "@components/keyframes";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { markTypingEmojiFailed, typingEmojiSource } from "@utils/typingEmojis";
import { observer } from "mobx-react-lite";

const ANIMATIONS: Record<
  TypingEmojiAnimation,
  { keyframes: Keyframes; duration: number; stagger: number }
> = {
  bounce: { keyframes: typingDotAnimation, duration: 1.2, stagger: 0.2 },
  shimmer: { keyframes: typingShimmerAnimation, duration: 1.5, stagger: 0.25 },
  wave: { keyframes: typingWaveAnimation, duration: 1.2, stagger: 0.15 },
  pulse: { keyframes: typingPulseAnimation, duration: 1.2, stagger: 0.2 },
  spin: { keyframes: typingSpinAnimation, duration: 1.8, stagger: 0.3 },
  jelly: { keyframes: typingJellyAnimation, duration: 1.4, stagger: 0.2 }
};

interface TypingTrioProps {
  emojis: APITypingEmojis | null;
  animation?: TypingEmojiAnimation;
  emojiSize: number;
  dotSize: number;
  dotColor: string;
}

export const TypingTrio = observer(
  ({
    emojis,
    animation = "bounce",
    emojiSize,
    dotSize,
    dotColor
  }: TypingTrioProps) => {
    const reducedMotion = usePrefersReducedMotion();

    const motion = (index: number) => {
      if (reducedMotion) return undefined;
      const { keyframes, duration, stagger } =
        ANIMATIONS[emojis ? animation : "bounce"];
      return {
        animation: `${keyframes} ${duration}s infinite ease-in-out`,
        animationDelay: `${index * stagger}s`
      };
    };

    if (!emojis)
      return (
        <>
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              style={{
                width: dotSize,
                height: dotSize,
                borderRadius: "50%",
                backgroundColor: dotColor,
                flexShrink: 0
              }}
              css={motion(index)}
            />
          ))}
        </>
      );

    return (
      <>
        {emojis.map((slot, index) => {
          const source = typingEmojiSource(slot);
          const slotStyle = {
            width: emojiSize,
            height: emojiSize,
            flexShrink: 0
          };

          if (!source)
            return (
              <span
                key={index}
                style={{
                  ...slotStyle,
                  fontSize: emojiSize,
                  lineHeight: 1,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
                css={motion(index)}
              >
                {slot.type === "unicode" ? slot.value : null}
              </span>
            );

          return (
            <img
              key={index}
              src={source}
              alt={slot.type === "expression" ? slot.name : slot.value}
              draggable={false}
              style={{ ...slotStyle, objectFit: "contain" }}
              css={motion(index)}
              onError={() => {
                if (slot.type === "expression") markTypingEmojiFailed(slot.id);
              }}
            />
          );
        })}
      </>
    );
  }
);
