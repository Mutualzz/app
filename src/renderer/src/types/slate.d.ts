import type { InteractionOptionValue } from "@mutualzz/types";
import type { BaseEditor, BaseRange, Descendant } from "slate";
import { type HistoryEditor } from "slate-history";
import { type ReactEditor } from "slate-react";

export interface BlockQuoteElement {
  type: "blockquote";
  children: Descendant[];
}

export interface LineElement {
  type: "line";
  children: Descendant[];
}

export interface HeadingElement {
  type: "heading";
  level: 1 | 2 | 3;
  children: Descendant[];
}

export interface LinkElement {
  type: "link";
  url: string;
  children: Descendant[];
}

export interface EmojiElement {
  type: "emoji";
  url: string;
  unicode: string;
  name: string;
  children: EmptyText[];
}

export interface MentionElement {
  type: "mention";
  mentionType: MentionType;
  id: string;
  children: EmptyText[];
}

export interface ChannelLinkElement {
  type: "channelLink";
  id: string;
  children: EmptyText[];
}

export interface CommandMentionElement {
  type: "commandMention";
  id: string;
  name: string;
  children: EmptyText[];
}

export interface CommandOptionElement {
  type: "commandOption";
  name: string;
  picked?: { text: string; value: InteractionOptionValue | File };
  values?: { text: string; value: InteractionOptionValue | File }[];
  children: EmptyText[];
}

export interface AppLinkElement {
  type: "appLink";
  url: string;
  children: EmptyText[];
}

export interface TimestampElement {
  type: "timestamp";
  raw: string;
  children: EmptyText[];
}

export interface CustomEmojiElement {
  type: "customEmoji";
  url: string;
  id: string;
  name: string;
  animated: boolean;
  children: EmptyText[];
}

type CodeBlockElement = {
  type: "codeBlock";
  lang: string;
  children: Descendant[];
};

export interface Text {
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  spoiler?: boolean;
  color?: string;
  effect?: string;
  codeBlock?: boolean;
  codeColor?: string;
  isMarker?: boolean;
  small?: boolean;
  text: string;
}

export interface EmptyText {
  text: string;
}

export type FormatKey =
  | keyof Omit<
      Text,
      "text" | "isMarker" | "small" | "effect" | "codeBlock" | "codeColor"
    >
  | "blockquote";

export type Element =
  | BlockQuoteElement
  | LineElement
  | HeadingElement
  | EmojiElement
  | CustomEmojiElement
  | LinkElement
  | MentionElement
  | ChannelLinkElement
  | CommandMentionElement
  | CommandOptionElement
  | AppLinkElement
  | TimestampElement
  | CodeBlockElement;

export type Editor = BaseEditor &
  ReactEditor &
  HistoryEditor & {
    enableEmoticons?: boolean;
  };

declare module "slate" {
  interface CustomTypes {
    Editor: Editor;
    Element: Element;
    Text: Text;
    Range: BaseRange & Record<string, any>;
  }
}
