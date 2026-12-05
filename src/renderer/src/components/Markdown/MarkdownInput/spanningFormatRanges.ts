import { urlRegex } from "@mutualzz/client";
import {
  maskMarkdownEscapes,
  BOLD_PATTERN,
  ITALIC_PATTERN,
  ITALIC_UNDERSCORE_PATTERN,
  STRIKETHROUGH_PATTERN,
  UNDERLINE_PATTERN
} from "@mutualzz/validators";
import { type Descendant, Element, Node, type Range, Text } from "slate";
import { getInputCodeBlocks } from "./codeBlockDecorations";

const PLACEHOLDER = "\uFFFC";
const INLINE_CODE_PATTERN = /`[^`]+`/g;
const BLOCK_START_PATTERN = /^\s*(?:(?:[-*+]|\d+[.)]|-#)\s|$)/;

const FORMATS = [
  { pattern: UNDERLINE_PATTERN, type: "underline" },
  { pattern: BOLD_PATTERN, type: "bold" },
  { pattern: ITALIC_PATTERN, type: "italic" },
  { pattern: ITALIC_UNDERSCORE_PATTERN, type: "italic" },
  { pattern: STRIKETHROUGH_PATTERN, type: "strikethrough" }
] as const;

interface TextPiece {
  path: number[];
  start: number;
  end: number;
}

interface TextGroup {
  text: string;
  pieces: TextPiece[];
}

const maskText = (text: string) => text.replace(/[^\n]/g, PLACEHOLDER);

const collectGroups = (children: Descendant[]) => {
  const { lineKinds } = getInputCodeBlocks(children);
  const groups: TextGroup[] = [];
  let current: TextGroup | null = null;

  children.forEach((block, lineIndex) => {
    if (!Element.isElement(block) || lineKinds.has(lineIndex)) {
      current = null;
      return;
    }

    const startsBlock =
      block.type !== "line" || BLOCK_START_PATTERN.test(Node.string(block));
    if (!current || startsBlock) {
      current = { text: "", pieces: [] };
      groups.push(current);
    } else current.text += "\n";

    for (const [childIndex, child] of block.children.entries()) {
      if (!Text.isText(child)) {
        current.text += PLACEHOLDER;
        continue;
      }

      const start = current.text.length;
      current.text += child.text;
      current.pieces.push({
        path: [lineIndex, childIndex],
        start,
        end: current.text.length
      });
    }

    if (block.type !== "line") current = null;
  });

  return groups;
};

export const parseSpanningFormatRanges = (children: Descendant[]): Range[] => {
  const ranges: Range[] = [];

  for (const { text, pieces } of collectGroups(children)) {
    if (pieces.length < 2) continue;

    const findPiece = (index: number) =>
      pieces.find(({ start, end }) => start <= index && index < end);

    let masked = maskMarkdownEscapes(text)
      .replace(INLINE_CODE_PATTERN, maskText)
      .replace(urlRegex, (url) => {
        const content = url.replace(/[*_~|]+$/, "");
        return maskText(content) + url.slice(content.length);
      });

    for (const { pattern, type } of FORMATS) {
      for (const match of masked.matchAll(pattern)) {
        const matchEnd = match.index + match[0].length;
        const markerLength = (match[0].length - match[1].length) / 2;
        const closeStart = matchEnd - markerLength;

        masked =
          masked.slice(0, match.index) +
          maskText(masked.slice(match.index, match.index + markerLength)) +
          masked.slice(match.index + markerLength, closeStart) +
          maskText(masked.slice(closeStart, matchEnd)) +
          masked.slice(matchEnd);

        const openPiece = findPiece(match.index);
        const closePiece = findPiece(closeStart);
        if (!openPiece || !closePiece || openPiece === closePiece) continue;

        const openOffset = match.index - openPiece.start;
        const closeOffset = closeStart - closePiece.start;
        const openEnd = {
          path: openPiece.path,
          offset: openOffset + markerLength
        };
        const closePoint = { path: closePiece.path, offset: closeOffset };

        ranges.push(
          {
            isMarker: true,
            anchor: { path: openPiece.path, offset: openOffset },
            focus: openEnd
          },
          { [type]: true, anchor: openEnd, focus: closePoint },
          {
            isMarker: true,
            anchor: closePoint,
            focus: {
              path: closePiece.path,
              offset: closeOffset + markerLength
            }
          }
        );
      }
    }
  }

  return ranges;
};
