import type { MarkdownItAsync } from "@components/Markdown/MarkdownItAsync";
import type Token from "markdown-it/lib/token.mjs";
import { STRIKETHROUGH_PATTERN } from "@mutualzz/validators";
import { addFormatRule, wrapDelimited } from "./formatToken";

function processStrikethrough(tokens: Token[]) {
  for (const token of tokens) {
    if (token.children) processStrikethrough(token.children);
  }

  wrapDelimited(
    tokens,
    STRIKETHROUGH_PATTERN,
    "strikethrough",
    processStrikethrough
  );
}

export const strikethroughPlugin = (md: MarkdownItAsync) => {
  md.core.ruler.after("inline", "strikethrough", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processStrikethrough(token.children);
      }
    }
  });

  addFormatRule(md, "strikethrough", "del");
};
