import { appUrlFollowRegex } from "@utils/appUrl";
import type { Descendant, Text } from "slate";

const HEADING_PREFIX = /^#{1,3} /;

export function slateToMarkdown(value: Descendant[]): string {
  return value.map(serializeNode).join("\n");
}

function serializeChildren(children: Descendant[]): string {
  return children.reduceRight((following, child) => {
    const text = serializeNode(child);
    const needsSpace =
      "type" in child &&
      child.type === "appLink" &&
      !appUrlFollowRegex.test(following);

    return `${text}${needsSpace ? " " : ""}${following}`;
  }, "");
}

function serializeNode(node: Descendant): string {
  if ("text" in node) return serializeText(node);

  const element = node;
  const children = serializeChildren(element.children);

  switch (element.type) {
    case "heading":
      return HEADING_PREFIX.test(children)
        ? children
        : `${"#".repeat(element.level)} ${children}`;
    case "blockquote":
      return children
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
    case "emoji":
      return `:${element.name.replace(/^:+|:+$/g, "").toLowerCase()}:`;
    case "customEmoji":
      return `<${element.animated ? "a" : ""}:${element.name}:${element.id}>`;
    case "mention": {
      const mentionType = element.mentionType;
      const mentionId = element.id;

      if (mentionType === "role") return `<@&${mentionId}>`;
      if (mentionType === "everyone") return `@everyone`;
      if (mentionType === "here") return `@here`;
      return `<@${mentionId}>`;
    }
    case "channelLink":
      return `<#${element.id}>`;
    case "commandMention":
      return `</${element.name}:${element.id}>`;
    case "appLink":
      return element.url;
    case "timestamp":
      return element.raw;
    case "line":
    default:
      return children;
  }
}

function serializeText(textNode: Text): string {
  let text = textNode.text.replace(/\n/g, "  \n");

  if (textNode.code) text = `\`${text}\``;
  if (textNode.bold) text = `**${text}**`;
  if (textNode.italic) text = `*${text}*`;
  if (textNode.underline) text = `__${text}__`;
  if (textNode.strikethrough) text = `~~${text}~~`;
  if (textNode.spoiler) text = `||${text}||`;

  return text;
}
