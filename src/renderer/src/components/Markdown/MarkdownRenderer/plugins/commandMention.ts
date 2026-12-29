import { processCommandMentionTokens } from "@mutualzz/client";
import type { MarkdownItAsync } from "../../MarkdownItAsync";

export const commandMentionPlugin = (markdown: MarkdownItAsync) => {
  markdown.core.ruler.after("inline", "command_mention", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processCommandMentionTokens(token.children);
      }
    }
  });

  markdown.renderer.rules.command_mention = (tokens, index) => {
    const token = tokens[index];
    const { escapeHtml } = markdown.utils;
    const name = escapeHtml(token.attrGet("name") ?? "");
    const id = escapeHtml(token.attrGet("id") ?? "");

    return `<commandmention data-name="${name}" data-id="${id}"></commandmention>`;
  };
};
