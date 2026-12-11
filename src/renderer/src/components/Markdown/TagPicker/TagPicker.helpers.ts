import { maskMarkdownEscapes } from "@mutualzz/validators";

export const MARKDOWN_TAG_NAMES = ["color", "effect", "anim"] as const;

export type MarkdownTagName = (typeof MARKDOWN_TAG_NAMES)[number];

export type TagSuggestionQuery =
  | { stage: "name"; start: number; query: string }
  | {
      stage: "value";
      start: number;
      tagName: MarkdownTagName;
      query: string;
    };

export const isSameTagQuery = (
  first: TagSuggestionQuery | null,
  second: TagSuggestionQuery | null
) => {
  if (!first || !second) return first === second;
  return (
    first.stage === second.stage &&
    first.start === second.start &&
    first.query === second.query &&
    (first.stage === "name" ||
      (second.stage === "value" && first.tagName === second.tagName))
  );
};

const TAG_QUERY_RE = /\[([a-z]*)(?:=([^\]\s]*))?$/i;
const TAG_REST_RE = /^([^\]\s[]*)\]/;

const isCompletedTag = (textAfter: string, value: string | undefined) => {
  const rest = TAG_REST_RE.exec(textAfter);
  if (!rest) return false;
  return value === undefined || `${value}${rest[1]}`.length > 0;
};

export const getTagSuggestionQuery = (
  text: string,
  caretOffset: number
): TagSuggestionQuery | null => {
  const match = maskMarkdownEscapes(text)
    .slice(0, caretOffset)
    .match(TAG_QUERY_RE);
  if (!match || match.index === undefined) return null;

  const name = match[1].toLowerCase();
  const value = match[2];
  if (isCompletedTag(text.slice(caretOffset), value)) return null;

  if (value === undefined) {
    return { stage: "name", start: match.index, query: name };
  }

  const tagName = MARKDOWN_TAG_NAMES.find((candidate) => candidate === name);
  if (!tagName) return null;

  return {
    stage: "value",
    start: match.index,
    tagName,
    query: value.toLowerCase()
  };
};
