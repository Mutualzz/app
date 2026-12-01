import { processChannelLinkTokens } from "@mutualzz/client";
import type { MarkdownItAsync } from "../../MarkdownItAsync";

export const channelLinkPlugin = (markdown: MarkdownItAsync) => {
  markdown.core.ruler.after("inline", "channel_link", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processChannelLinkTokens(token.children);
      }
    }
  });

  markdown.renderer.rules.channel_link = (tokens, index) => {
    const token = tokens[index];
    const id = token.attrGet("id") ?? "";

    return `<channellink data-id="${markdown.utils.escapeHtml(id)}"></channellink>`;
  };
};
