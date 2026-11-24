export const MARKDOWN_TAG_NAMES = ["color", "effect"] as const;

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

export const getTagSuggestionQuery = (
  text: string,
  caretOffset: number
): TagSuggestionQuery | null => {
  const match = text.slice(0, caretOffset).match(TAG_QUERY_RE);
  if (!match || match.index === undefined) return null;

  const name = match[1].toLowerCase();
  const value = match[2];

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
