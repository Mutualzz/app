import { type CSSObject, keyframes } from "@emotion/react";
import type { MarkdownTextAnimation } from "@mutualzz/types";
import {
  Children,
  cloneElement,
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode
} from "react";

const MAX_ANIMATED_LETTERS = 120;

const wave = keyframes({
  "0%, 100%": { transform: "translateY(0)" },
  "50%": { transform: "translateY(-0.2em)" }
});

const bounce = keyframes({
  "0%, 60%, 100%": { transform: "translateY(0)" },
  "30%": { transform: "translateY(-0.14em)" }
});

const shake = keyframes({
  "0%, 100%": { transform: "translate(0, 0)" },
  "20%": { transform: "translate(-0.06em, 0.04em)" },
  "40%": { transform: "translate(0.05em, -0.05em)" },
  "60%": { transform: "translate(-0.04em, -0.03em)" },
  "80%": { transform: "translate(0.06em, 0.05em)" }
});

const jelly = keyframes({
  "0%, 100%": { transform: "scale(1, 1)" },
  "30%": { transform: "scale(1.1, 0.9)" },
  "50%": { transform: "scale(0.94, 1.06)" },
  "70%": { transform: "scale(1.02, 0.98)" }
});

const pulse = keyframes({
  "0%, 28%, 70%, 100%": { transform: "scale(1)" },
  "14%, 42%": { transform: "scale(1.1)" }
});

const ANIMATION_STYLES: Record<
  MarkdownTextAnimation,
  { animation: string; stepMs: number }
> = {
  wave: { animation: `${wave} 1.2s ease-in-out infinite`, stepMs: 80 },
  bounce: {
    animation: `${bounce} 1s cubic-bezier(0.3, 0, 0.3, 1) infinite`,
    stepMs: 60
  },
  shake: { animation: `${shake} 0.3s linear infinite`, stepMs: -70 },
  jelly: { animation: `${jelly} 1s ease-in-out infinite`, stepMs: 50 },
  pulse: { animation: `${pulse} 1.3s ease-in-out infinite`, stepMs: 0 }
};

const UNIT_SELECTOR = "[data-anim-unit]";

const getAnimationCss = (animation: MarkdownTextAnimation): CSSObject => {
  const { animation: animationValue, stepMs } = ANIMATION_STYLES[animation];
  const running: CSSObject = {
    animation: animationValue,
    animationDelay: `calc(var(--anim-index, 0) * ${stepMs}ms)`
  };

  return {
    [`& ${UNIT_SELECTOR}`]: {
      display: "inline-block",
      lineHeight: 1,
      transformOrigin: "50% 80%"
    },
    [`&:hover ${UNIT_SELECTOR}`]: running,
    "@media (prefers-reduced-motion: reduce)": {
      [`&:hover ${UNIT_SELECTOR}`]: { animation: "none" }
    },
    [`[data-reduced-motion] &:hover ${UNIT_SELECTOR}`]: { animation: "none" }
  };
};

let graphemeSegmenter: Intl.Segmenter | null = null;

const splitGraphemes = (text: string) => {
  graphemeSegmenter ??= new Intl.Segmenter(undefined, {
    granularity: "grapheme"
  });
  return Array.from(
    graphemeSegmenter.segment(text),
    (segment) => segment.segment
  );
};

const countLetters = (node: ReactNode): number => {
  let total = 0;
  Children.forEach(node, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      total += splitGraphemes(String(child)).filter(
        (grapheme) => grapheme.trim().length > 0
      ).length;
      return;
    }
    if (!isValidElement(child)) return;
    const childProps = child.props as { children?: ReactNode };
    total +=
      childProps.children === undefined ? 1 : countLetters(childProps.children);
  });
  return total;
};

const unitStyle = (index: number) =>
  ({ "--anim-index": index }) as CSSProperties;

const splitIntoUnits = (node: ReactNode, counter: { index: number }) =>
  Children.map(node, (child): ReactNode => {
    if (typeof child === "string" || typeof child === "number") {
      return String(child)
        .split(/(\s+)/)
        .map((part, partIndex) => {
          if (part.length === 0) return null;
          if (/^\s+$/.test(part)) return part;
          return (
            <span key={partIndex} css={{ whiteSpace: "nowrap" }}>
              {splitGraphemes(part).map((grapheme, graphemeIndex) => (
                <span
                  key={graphemeIndex}
                  data-anim-unit=""
                  style={unitStyle(counter.index++)}
                >
                  <span data-anim-glyph="">{grapheme}</span>
                </span>
              ))}
            </span>
          );
        });
    }

    if (!isValidElement(child)) return child;

    const element = child as ReactElement<{ children?: ReactNode }>;
    if (element.props.children === undefined) {
      return (
        <span data-anim-unit="" style={unitStyle(counter.index++)}>
          {element}
        </span>
      );
    }

    return cloneElement(
      element,
      undefined,
      splitIntoUnits(element.props.children, counter)
    );
  });

interface Props {
  animation: MarkdownTextAnimation;
  children: ReactNode;
}

export const TextAnimation = ({ animation, children }: Props) => {
  const fitsPerLetter = countLetters(children) <= MAX_ANIMATED_LETTERS;

  return (
    <span css={getAnimationCss(animation)}>
      {fitsPerLetter ? (
        splitIntoUnits(children, { index: 0 })
      ) : (
        <span data-anim-unit="" css={{ maxWidth: "100%" }}>
          <span data-anim-glyph="">{children}</span>
        </span>
      )}
    </span>
  );
};
