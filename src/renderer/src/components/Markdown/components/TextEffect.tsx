import {
  getDisplayNameCss,
  getGlyphFillCss
} from "@components/Profile/shared/ProfileDisplayName";
import type { DisplayNameEffect } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-web";
import {
  TextClipEffectContext,
  useMarkdownColor
} from "../MarkdownRenderer/MarkdownColor.context";
import { type ReactNode, useLayoutEffect, useRef } from "react";

interface Props {
  effect: DisplayNameEffect;
  children: ReactNode;
}

const UNIT_SELECTOR = "[data-anim-unit]";
const GLYPH_SELECTOR = "[data-anim-glyph]";

const measureAnimatedUnits = (container: HTMLElement) => {
  const units = container.querySelectorAll<HTMLElement>(UNIT_SELECTOR);
  if (units.length === 0) return;

  let runX = 0;
  let previous: HTMLElement | null = null;
  for (const unit of units) {
    if (previous) {
      const sameLine = unit.offsetTop === previous.offsetTop;
      runX +=
        sameLine && unit.offsetLeft >= previous.offsetLeft
          ? unit.offsetLeft - previous.offsetLeft
          : previous.offsetWidth;
    }
    unit.style.setProperty("--fill-x", `${-runX}px`);
    previous = unit;
  }

  const totalWidth = runX + (previous?.offsetWidth ?? 0);
  container.style.setProperty("--fill-width", `${totalWidth}px`);
};

export const TextEffect = ({ effect, children }: Props) => {
  const { theme } = useTheme();
  const color = useMarkdownColor();
  const ref = useRef<HTMLSpanElement>(null);

  const clipsText = effect === "rainbow" || effect === "shimmer";
  const glyphFill = clipsText
    ? getGlyphFillCss({ effect, color }, theme)
    : null;

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container || !glyphFill) return;

    measureAnimatedUnits(container);
    const observer = new ResizeObserver(() => measureAnimatedUnits(container));
    observer.observe(container);
    return () => observer.disconnect();
  });

  return (
    <span
      ref={ref}
      css={{
        ...getDisplayNameCss({ effect, color }, theme, {
          animateOnHover: true
        }),
        ...(glyphFill && {
          [`& ${GLYPH_SELECTOR}`]: glyphFill.rest,
          [`&:hover ${GLYPH_SELECTOR}`]: {
            animation: glyphFill.animation,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" }
          }
        })
      }}
    >
      <TextClipEffectContext value={clipsText}>
        {children}
      </TextClipEffectContext>
    </span>
  );
};
