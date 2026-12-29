import { twemojiFileName } from "@mutualzz/client";
import type { Descendant } from "slate";
import { getEmoji } from "./emojis/emojis";
import { TWEMOJI_URL } from "./urls";
import { getAppStore } from "@hooks/useStores";
import { parseTextPill } from "./textPill";
import { isInsideInlineCode } from "@components/Markdown/ChannelPicker/ChannelPicker.helpers";
import { APP_URL_IN_TEXT_SOURCE } from "./appUrl";
import { findMarkdownEscapes } from "@mutualzz/validators";

const REPEATED_SHORTCODE_COLONS = /:{2,}([a-zA-Z0-9_+-]+):{2,}/g;

export const collapseRepeatedShortcodeColons = (markdown: string) =>
  markdown.replace(REPEATED_SHORTCODE_COLONS, (match, shortcode: string) =>
    getEmoji(shortcode.toLowerCase()) ? `:${shortcode}:` : match
  );

export function markdownToSlate(markdown: string): Descendant[] {
  const lines = collapseRepeatedShortcodeColons(markdown).split(/\r?\n/);
  const result: Descendant[] = [];
  let isInCodeBlock = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) isInCodeBlock = !isInCodeBlock;

    if (trimmed === "") {
      result.push({ type: "line", children: [{ text: "" }] });
      continue;
    }

    const headingMatch = /^#{1,3} /.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[0].trim().length as 1 | 2 | 3;
      result.push({
        type: "heading",
        level,
        children: parseInlineMarkdown(trimmed, isInCodeBlock)
      });
      continue;
    }

    if (trimmed.startsWith(">")) {
      result.push({
        type: "blockquote",
        children: [
          {
            type: "line",
            children: parseInlineMarkdown(
              trimmed.replace(/^>\s?/, ""),
              isInCodeBlock
            )
          }
        ]
      });
      continue;
    }

    result.push({
      type: "line",
      children: parseInlineMarkdown(trimmed, isInCodeBlock)
    });
  }

  return result;
}

const VOID_INLINE_PATTERN = new RegExp(
  `(${APP_URL_IN_TEXT_SOURCE}|<a?:[^:]+:\\d+>|<@&?\\d+>|<#\\d+>|<\\/[^\\s/:<>]{1,32}(?: [^\\s/:<>]{1,32}){0,2}:\\d+>|<t:-?\\d{1,13}(?::[tTdDfFR])?>|@everyone|@here|:[a-zA-Z0-9_]+:)`,
  "g"
);

function parseInlineMarkdown(
  input: string,
  isInCodeBlock: boolean
): Descendant[] {
  const parts = input.split(VOID_INLINE_PATTERN);
  const escapes = new Set(findMarkdownEscapes(input));
  const nodes: Descendant[] = [];
  let textBefore = "";

  for (const part of parts) {
    if (!part) continue;

    const partStart = textBefore;
    textBefore += part;

    if (escapes.has(partStart.length - 1)) {
      nodes.push({ text: part });
      continue;
    }

    const pill = parseTextPill(part);
    if (pill) {
      nodes.push(
        isInCodeBlock || isInsideInlineCode(partStart)
          ? { text: part }
          : { ...pill, children: [{ text: "" }] }
      );
      continue;
    }

    // custom emoji  <a:name:id>  or  <:name:id>
    const customEmojiMatch = /^<(a)?:([^:]+):(\d+)>$/.exec(part);
    if (customEmojiMatch) {
      const id = customEmojiMatch[3];
      const expression = getAppStore().expressions.get(id);

      nodes.push({
        type: "customEmoji",
        name: customEmojiMatch[2],
        id,
        animated: !!customEmojiMatch[1],
        url: expression?.url ?? "",
        children: [{ text: "" }]
      });
      continue;
    }

    // user mention  <@id>
    const userMentionMatch = /^<@(\d+)>$/.exec(part);
    if (userMentionMatch) {
      nodes.push({
        type: "mention",
        mentionType: "user",
        id: userMentionMatch[1],
        children: [{ text: "" }]
      });
      continue;
    }

    // role mention  <@&id>
    const roleMentionMatch = /^<@&(\d+)>$/.exec(part);
    if (roleMentionMatch) {
      nodes.push({
        type: "mention",
        mentionType: "role",
        id: roleMentionMatch[1],
        children: [{ text: "" }]
      });
      continue;
    }

    if (part === "@everyone") {
      nodes.push({
        type: "mention",
        mentionType: "everyone",
        id: "everyone",
        children: [{ text: "" }]
      });
      continue;
    }
    if (part === "@here") {
      nodes.push({
        type: "mention",
        mentionType: "here",
        id: "here",
        children: [{ text: "" }]
      });
      continue;
    }

    // standard emoji shortcode  :smile:
    const shortcodeMatch = /^:[a-zA-Z0-9_]+:$/.exec(part);
    if (shortcodeMatch) {
      const shortcode = part.slice(1, -1).toLowerCase();
      const emoji = getEmoji(shortcode);
      if (emoji) {
        nodes.push({
          type: "emoji",
          name: emoji.shortcodes?.[0] ?? shortcode,
          url: `${TWEMOJI_URL}/${twemojiFileName(emoji.hexcode)}.svg`,
          unicode: emoji.emoji,
          children: [{ text: "" }]
        });
        continue;
      }
    }

    // Plain text — raw markdown preserved for decorate
    nodes.push({ text: part });
  }

  return padInlineVoids(mergeTextNodes(nodes));
}

function mergeTextNodes(nodes: Descendant[]): Descendant[] {
  return nodes.reduce<Descendant[]>((merged, node) => {
    const previous = merged.at(-1);
    if (previous && "text" in previous && "text" in node)
      merged[merged.length - 1] = { text: previous.text + node.text };
    else merged.push(node);
    return merged;
  }, []);
}

function padInlineVoids(nodes: Descendant[]): Descendant[] {
  const padded: Descendant[] = [];

  for (const node of nodes) {
    const previous = padded.at(-1);
    if (!("text" in node) && (!previous || !("text" in previous)))
      padded.push({ text: "" });
    padded.push(node);
  }

  const last = padded.at(-1);
  if (!last || !("text" in last)) padded.push({ text: "" });

  return padded;
}
