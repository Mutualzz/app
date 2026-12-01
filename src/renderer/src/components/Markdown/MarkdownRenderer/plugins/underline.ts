import type { MarkdownItAsync } from "@components/Markdown/MarkdownItAsync";
import type Token from "markdown-it/lib/token.mjs";
import { UNDERLINE_PATTERN } from "@mutualzz/validators";
import { addFormatRule, wrapDelimited } from "./formatToken";

function processUnderline(tokens: Token[]) {
  for (const token of tokens) {
    if (token.children) processUnderline(token.children);
  }

  wrapDelimited(tokens, UNDERLINE_PATTERN, "underline", processUnderline);
}

export const underlinePlugin = (md: MarkdownItAsync) => {
  md.core.ruler.after("inline", "underline", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processUnderline(token.children);
      }
    }
  });

  addFormatRule(md, "underline", "u");
};
