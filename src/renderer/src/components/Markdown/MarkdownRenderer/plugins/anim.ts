import type { MarkdownItAsync } from "@components/Markdown/MarkdownItAsync";
import { processAnimTokens } from "@mutualzz/client";

export const animPlugin = (md: MarkdownItAsync) => {
  md.core.ruler.after("effect", "anim", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processAnimTokens(token.children);
      }
    }
  });

  md.renderer.rules.anim_open = (tokens, idx) => {
    const animation = tokens[idx].attrGet("anim") ?? "";
    return `<span data-markdown-anim="${md.utils.escapeHtml(animation)}">`;
  };

  md.renderer.rules.anim_close = () => `</span>`;
};
