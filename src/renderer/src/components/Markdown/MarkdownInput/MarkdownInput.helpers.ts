import type { CSSObject, Theme } from "@emotion/react";
import {
  ANIM_CLOSE,
  ANIM_RE,
  EFFECT_CLOSE,
  EFFECT_RE,
  resolveMarkdownTextAnimation,
  resolveMarkdownTextEffect
} from "@mutualzz/client";
import {
  type Color,
  type ColorLike,
  createColor,
  formatColor,
  isValidColorInput,
  resolveColor,
  resolveTypographyColor,
  type TypographyColor
} from "@mutualzz/ui-core";
import {
  findMarkdownEscapes,
  isWordCharacter,
  maskMarkdownEscapes,
  resolveMarkdownTextColor
} from "@mutualzz/validators";
import { Editor, Element, type Node, type Range, Text } from "slate";

const tokenDefs = [
  { symbol: "**", type: "bold" },
  { symbol: "*", type: "italic" },
  { symbol: "__", type: "underline" },
  { symbol: "~~", type: "strikethrough" },
  { symbol: "`", type: "code" },
  { symbol: "_", type: "italic" }
] as const;

type TokenType = (typeof tokenDefs)[number]["type"];

const canUseUnderscore = (text: string, index: number, isClosing: boolean) =>
  !isWordCharacter(isClosing ? text[index + 1] : text[index - 1]);

export const parseEscapeMarkerRanges = (
  text: string,
  path: number[]
): Range[] =>
  findMarkdownEscapes(text).map((offset) => ({
    isMarker: true,
    anchor: { path, offset },
    focus: { path, offset: offset + 1 }
  }));

export const parseMarkdownToRanges = (
  rawText: string,
  path: number[]
): Range[] => {
  const text = maskMarkdownEscapes(rawText);
  const ranges: Range[] = [];
  const stacks: Record<TokenType, { offset: number; symbol: string }[]> = {
    bold: [],
    italic: [],
    strikethrough: [],
    underline: [],
    code: []
  };

  let i = 0;
  while (i < text.length) {
    const match = tokenDefs.find(
      ({ symbol, type }) =>
        text.startsWith(symbol, i) &&
        (symbol !== "_" ||
          canUseUnderscore(text, i, stacks[type].at(-1)?.symbol === "_"))
    );

    if (match) {
      const { symbol, type } = match;
      const stack = stacks[type];

      if (stack.length > 0) {
        const { offset: startOffset } = stack.pop()!;
        const markerLength = symbol.length;
        const contentStart = startOffset + markerLength;
        const contentEnd = i;

        if (contentEnd > contentStart) {
          ranges.push({
            isMarker: true,
            anchor: { path, offset: startOffset },
            focus: { path, offset: startOffset + markerLength }
          });

          ranges.push({
            [type]: true,
            anchor: { path, offset: contentStart },
            focus: { path, offset: contentEnd }
          });

          ranges.push({
            isMarker: true,
            anchor: { path, offset: contentEnd },
            focus: { path, offset: contentEnd + markerLength }
          });
        }
      } else stack.push({ offset: i, symbol });

      i += symbol.length;
    } else i++;
  }

  return ranges;
};

const HEADING_MARKER = /^#{1,3} /;

export const parseHeadingMarkerRanges = (
  children: Node[],
  text: string,
  path: number[]
): Range[] => {
  const block = children[path[0]];
  if (
    path[path.length - 1] !== 0 ||
    !block ||
    !("type" in block) ||
    block.type !== "heading"
  ) {
    return [];
  }

  const match = HEADING_MARKER.exec(text);
  if (!match) return [];

  return [
    {
      isMarker: true,
      anchor: { path, offset: 0 },
      focus: { path, offset: match[0].length }
    }
  ];
};

const SMALL_TEXT_MARKER = /^\s*-#\s+(?=\S|$)/;

export const parseSmallTextRanges = (
  editor: Editor,
  node: Node,
  path: number[]
): Range[] => {
  if (!Element.isElement(node)) return [];
  if (node.type !== "line" && node.type !== "blockquote") return [];

  const [firstChild] = node.children;
  if (!Text.isText(firstChild)) return [];

  const match = SMALL_TEXT_MARKER.exec(firstChild.text);
  if (!match) return [];

  const markerStart = { path: [...path, 0], offset: 0 };
  const markerEnd = { path: [...path, 0], offset: match[0].length };

  return [
    { small: true, anchor: markerStart, focus: Editor.end(editor, path) },
    { isMarker: true, anchor: markerStart, focus: markerEnd }
  ];
};

type DecoratedRange = Range & {
  spoiler?: boolean;
  isMarker?: boolean;
  color?: string;
  effect?: string;
};

const COLOR_RANGE_RE = /\[color=([^\]]+)\]([\s\S]*?)\[\/color\]/gi;
const COLOR_CLOSE = "[/color]";

export const parseColorRanges = (
  rawText: string,
  path: number[]
): DecoratedRange[] => {
  const text = maskMarkdownEscapes(rawText);
  const ranges: DecoratedRange[] = [];
  let match: RegExpExecArray | null;

  COLOR_RANGE_RE.lastIndex = 0;
  while ((match = COLOR_RANGE_RE.exec(text))) {
    const resolved = resolveMarkdownTextColor(match[1]);
    if (!resolved) continue;

    const start = match.index;
    const openLen = match[0].length - match[2].length - COLOR_CLOSE.length;
    const contentStart = start + openLen;
    const contentEnd = contentStart + match[2].length;
    const end = contentEnd + COLOR_CLOSE.length;

    ranges.push({
      isMarker: true,
      anchor: { path, offset: start },
      focus: { path, offset: contentStart }
    });

    if (contentEnd > contentStart) {
      ranges.push({
        color: resolved,
        anchor: { path, offset: contentStart },
        focus: { path, offset: contentEnd }
      });
    }

    ranges.push({
      isMarker: true,
      anchor: { path, offset: contentEnd },
      focus: { path, offset: end }
    });
  }

  return ranges;
};

export const parseEffectRanges = (
  rawText: string,
  path: number[]
): DecoratedRange[] => {
  const text = maskMarkdownEscapes(rawText);
  const ranges: DecoratedRange[] = [];
  const effectRegex = new RegExp(EFFECT_RE.source, "gi");
  let match: RegExpExecArray | null;

  while ((match = effectRegex.exec(text))) {
    const effect = resolveMarkdownTextEffect(match[1]);
    if (!effect) continue;

    const start = match.index;
    const openLength = match[0].length - match[2].length - EFFECT_CLOSE.length;
    const contentStart = start + openLength;
    const contentEnd = contentStart + match[2].length;
    const end = contentEnd + EFFECT_CLOSE.length;

    ranges.push({
      isMarker: true,
      anchor: { path, offset: start },
      focus: { path, offset: contentStart }
    });

    if (contentEnd > contentStart) {
      ranges.push({
        effect,
        anchor: { path, offset: contentStart },
        focus: { path, offset: contentEnd }
      });
    }

    ranges.push({
      isMarker: true,
      anchor: { path, offset: contentEnd },
      focus: { path, offset: end }
    });
  }

  return ranges;
};

export const parseAnimRanges = (
  rawText: string,
  path: number[]
): DecoratedRange[] => {
  const text = maskMarkdownEscapes(rawText);
  const ranges: DecoratedRange[] = [];
  const animRegex = new RegExp(ANIM_RE.source, "gi");
  let match: RegExpExecArray | null;

  while ((match = animRegex.exec(text))) {
    if (!resolveMarkdownTextAnimation(match[1])) continue;

    const start = match.index;
    const openLength = match[0].length - match[2].length - ANIM_CLOSE.length;
    const contentEnd = start + openLength + match[2].length;

    ranges.push({
      isMarker: true,
      anchor: { path, offset: start },
      focus: { path, offset: start + openLength }
    });

    ranges.push({
      isMarker: true,
      anchor: { path, offset: contentEnd },
      focus: { path, offset: contentEnd + ANIM_CLOSE.length }
    });
  }

  return ranges;
};

export const parseSpoilerRanges = ([node, path]: [
  Node,
  number[]
]): DecoratedRange[] => {
  if (!("children" in node)) return [];

  const children = node.children as Node[];
  const ranges: DecoratedRange[] = [];

  interface Pos {
    childIndex: number;
    offset: number;
  }

  const findNextToken = (from: Pos): Pos | null => {
    for (
      let childIndex = from.childIndex;
      childIndex < children.length;
      childIndex++
    ) {
      const child = children[childIndex];
      if (!Text.isText(child)) continue;

      const startOffset = childIndex === from.childIndex ? from.offset : 0;
      const at = maskMarkdownEscapes(child.text).indexOf("||", startOffset);
      if (at !== -1) return { childIndex: childIndex, offset: at };
    }

    return null;
  };

  let cursor: Pos = { childIndex: 0, offset: 0 };

  while (true) {
    const open = findNextToken(cursor);
    if (!open) break;

    const afterOpen: Pos = {
      childIndex: open.childIndex,
      offset: open.offset + 2
    };
    const close = findNextToken(afterOpen);
    if (!close) break;

    ranges.push({
      isMarker: true,
      anchor: { path: [...path, open.childIndex], offset: open.offset },
      focus: {
        path: [...path, open.childIndex],
        offset: open.offset + 2
      }
    });

    const contentAnchor = {
      path: [...path, open.childIndex],
      offset: open.offset + 2
    };
    const contentFocus = {
      path: [...path, close.childIndex],
      offset: close.offset
    };

    if (
      contentAnchor.path.join(",") !== contentFocus.path.join(",") ||
      contentAnchor.offset !== contentFocus.offset
    ) {
      ranges.push({
        spoiler: true,
        anchor: contentAnchor,
        focus: contentFocus
      });
    }

    ranges.push({
      isMarker: true,
      anchor: { path: [...path, close.childIndex], offset: close.offset },
      focus: {
        path: [...path, close.childIndex],
        offset: close.offset + 2
      }
    });

    cursor = { childIndex: close.childIndex, offset: close.offset + 2 };
  }

  return ranges;
};

export const resolveMarkdownStyles = (
  theme: Theme,
  color: Color | ColorLike,
  textColor: TypographyColor | ColorLike | "inherit"
): Record<string, CSSObject> => {
  const resolvedColor = resolveColor(color, theme);

  const parsedTextColor = resolveTypographyColor(textColor, theme);

  const isColorLike = isValidColorInput(parsedTextColor);

  const isDark = createColor(resolvedColor).isDark();
  const solidTextColor = isDark
    ? theme.typography.colors.primary
    : formatColor(resolvedColor, {
        darken: 70
      });

  const textColorFinal = isColorLike
    ? parsedTextColor
    : theme.typography.colors.primary;

  return {
    outlined: {
      background: "transparent",
      border: `1px solid ${formatColor(resolvedColor)}`,
      color: textColorFinal,
      borderRadius: 8,
      ":focus": {
        outline: `2px solid ${resolvedColor}`
      }
    },
    solid: {
      background: resolvedColor,
      color: solidTextColor,
      border: "none",
      borderRadius: 8,
      ":focus": {
        outline: `2px solid ${resolvedColor}`
      }
    },
    plain: {
      background: "transparent",
      color: textColorFinal,
      border: "none",
      borderRadius: 8,
      ":focus": {
        outline: "none"
      }
    },
    soft: {
      backgroundColor: formatColor(resolvedColor, {
        format: "hexa",
        darken: 50
      }),
      color: textColorFinal,
      border: "none",
      borderRadius: 8,
      ":focus": {
        outline: `2px solid ${resolvedColor}`
      }
    }
  };
};
