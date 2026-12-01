import { processTimestampTokens } from "@mutualzz/client";
import type { MarkdownItAsync } from "../../MarkdownItAsync";

export const timestampPlugin = (markdown: MarkdownItAsync) => {
  markdown.core.ruler.after("inline", "timestamp", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processTimestampTokens(token.children);
      }
    }
  });

  markdown.renderer.rules.timestamp = (tokens, index) =>
    `<timestamp data-raw="${markdown.utils.escapeHtml(tokens[index].content)}"></timestamp>`;
};
