import type { MarkdownItAsync } from "@components/Markdown/MarkdownItAsync";
import { processCustomEmojiTokens } from "@mutualzz/client";
import { findCustomEmoji, getCustomEmoji } from "@utils/emojis/emojis";
import { type Expression } from "@stores/objects/Expression";

export const customEmojiPlugin = (md: MarkdownItAsync) => {
  md.core.ruler.after("emoji", "customEmoji", (state) => {
    for (let i = 0; i < state.tokens.length; i++) {
      const token = state.tokens[i];
      if (token.type === "inline" && token.children) {
        processCustomEmojiTokens(token.children);
      }
    }
  });

  const renderEmoji = (emoji: Expression) =>
    `<customemoji data-name="${md.utils.escapeHtml(emoji.name)}" data-url="${md.utils.escapeHtml(emoji.url)}" data-id="${md.utils.escapeHtml(emoji.id)}" data-animated="${emoji.animated}"></customemoji>`;

  md.renderer.rules.customEmoji = (tokens, index, _options, env) => {
    const emoji = findCustomEmoji(tokens[index].content);
    if (emoji) return renderEmoji(emoji);

    env.hasPendingEmoji = true;
    return "<pendingemoji></pendingemoji>";
  };

  md.renderer.asyncRules.customEmoji = async (tokens, index) => {
    const raw = tokens[index].content;
    const emoji = await getCustomEmoji(raw).catch(() => null);
    return emoji ? renderEmoji(emoji) : raw;
  };
};
