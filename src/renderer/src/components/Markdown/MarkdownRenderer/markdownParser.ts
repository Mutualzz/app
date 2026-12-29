import { emphasisPlugin } from "./plugins/emphasis";
import { spoilerPlugin } from "./plugins/spoiler";
import { colorPlugin } from "./plugins/color";
import { strikethroughPlugin } from "./plugins/strikethrough";
import { underlinePlugin } from "./plugins/underline";
import { brOnEmptyPlugin } from "./plugins/brOnEmpty";
import { linkPlugin } from "./plugins/links";
import { MarkdownItAsync } from "@components/Markdown/MarkdownItAsync";
import { customEmojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/customEmoji";
import { escapedTextPlugin } from "@components/Markdown/MarkdownRenderer/plugins/escapedText";
import { emojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/emoji";
import { mentionPlugin } from "@components/Markdown/MarkdownRenderer/plugins/mention";
import { effectPlugin } from "./plugins/effect";
import { animPlugin } from "./plugins/anim";
import { channelLinkPlugin } from "./plugins/channelLink";
import { commandMentionPlugin } from "./plugins/commandMention";
import { timestampPlugin } from "./plugins/timestamp";
import { smallTextPlugin } from "./plugins/smallText";
import type { RendererRole } from "./MarkdownRenderer.types";
import type Token from "markdown-it/lib/token.mjs";

const createMarkdown = (role: RendererRole) => {
  const instance = new MarkdownItAsync("default", {
    html: false,
    linkify: false,
    typographer: true,
    breaks: true
  });

  instance.linkify.set({
    fuzzyLink: false
  });

  instance.disable("emphasis");
  instance.disable("strikethrough");
  instance.disable("table");
  instance.disable("hr");
  instance.disable("image");

  if (role === "channel" || role === "preview") {
    instance.disable([
      "heading",
      "lheading",
      "code",
      "fence",
      "blockquote",
      "list",
      "reference",
      "html_block"
    ]);
  }

  if (role === "label") {
    instance.disable([
      "heading",
      "lheading",
      "code",
      "fence",
      "blockquote",
      "list",
      "reference",
      "html_block",
      "newline",
      "backticks",
      "link",
      "autolink"
    ]);
  }

  const isBlockRole = role === "chat" || role === "profile";

  instance.renderer.rules.hardbreak = () => (isBlockRole ? "<br>" : " ");
  instance.renderer.rules.softbreak = () =>
    isBlockRole && instance.options.breaks ? "<br>" : " ";

  if (isBlockRole) instance.use(brOnEmptyPlugin);
  if (isBlockRole) instance.use(smallTextPlugin);
  if (role !== "label") instance.use(spoilerPlugin);

  instance.use(colorPlugin);
  instance.use(effectPlugin);
  instance.use(animPlugin);
  if (role === "chat" || role === "channel" || role === "preview") {
    instance.use(mentionPlugin);
    instance.use(channelLinkPlugin);
  }

  if (role !== "label") instance.use(timestampPlugin);
  instance.use(strikethroughPlugin);
  instance.use(emphasisPlugin);
  instance.use(underlinePlugin);
  if (role !== "label") instance.use(linkPlugin);
  instance.use(emojiPlugin);
  instance.use(customEmojiPlugin);
  if (role === "chat" || role === "channel" || role === "preview")
    instance.use(commandMentionPlugin);
  instance.use(escapedTextPlugin);

  return instance;
};

const markdownByRole = new Map<RendererRole, MarkdownItAsync>();

export const getMarkdown = (role: RendererRole) => {
  const existing = markdownByRole.get(role);
  if (existing) return existing;
  const created = createMarkdown(role);
  markdownByRole.set(role, created);
  return created;
};

const collectPlainText = (tokens: Token[]): string =>
  tokens
    .map((token) => {
      if (token.children) return collectPlainText(token.children);
      if (token.type === "softbreak" || token.type === "hardbreak") return " ";
      if (token.type === "emoji") return token.attrGet("unicode") ?? "";
      if (token.type === "command_mention") return `/${token.attrGet("name")}`;
      if (token.type === "customEmoji") {
        const emojiName = /^<a?:([^:]+):\d+>$/.exec(token.content)?.[1];
        return emojiName ? `:${emojiName}:` : token.content;
      }
      if (token.type.endsWith("_open") || token.type.endsWith("_close"))
        return "";
      return token.content ?? "";
    })
    .join("");

export const markdownToPlainText = (
  value: string | null | undefined,
  role: RendererRole = "label"
) => {
  if (!value) return "";
  try {
    return collectPlainText(getMarkdown(role).parse(value, {}))
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return value;
  }
};
