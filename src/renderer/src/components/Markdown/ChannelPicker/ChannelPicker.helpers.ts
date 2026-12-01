export interface ChannelSuggestionQuery {
  path: string;
  start: number;
  search: string;
}

const CHANNEL_QUERY_RE = /(?:^|[\s*_~|(])#([^\s#*~|`<>@[\]]*)$/;

export const isSameChannelQuery = (
  first: ChannelSuggestionQuery | null,
  second: ChannelSuggestionQuery | null
) => {
  if (!first || !second) return first === second;
  return (
    first.path === second.path &&
    first.start === second.start &&
    first.search === second.search
  );
};

export const isInsideInlineCode = (textBefore: string) =>
  (textBefore.split("`").length - 1) % 2 === 1;

export const getChannelSuggestionQuery = (
  text: string,
  path: number[],
  caretOffset: number
): ChannelSuggestionQuery | null => {
  const textBefore = text.slice(0, caretOffset);
  const match = textBefore.match(CHANNEL_QUERY_RE);
  if (!match) return null;

  const start = caretOffset - match[1].length - 1;
  if (isInsideInlineCode(textBefore.slice(0, start))) return null;

  return { path: path.join(","), start, search: match[1] };
};
