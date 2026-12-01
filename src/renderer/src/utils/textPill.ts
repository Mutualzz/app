import { parseTimestamp } from "@mutualzz/client";
import type {
  AppLinkElement,
  ChannelLinkElement,
  TimestampElement
} from "@renderer/types/slate";
import { parseAppUrl } from "./appUrl";

export type TextPill =
  | Omit<ChannelLinkElement, "children">
  | Omit<AppLinkElement, "children">
  | Omit<TimestampElement, "children">;

export const parseTextPill = (raw: string): TextPill | null => {
  if (parseTimestamp(raw)) return { type: "timestamp", raw };

  const channelId = /^<#(\d+)>$/.exec(raw)?.[1];
  if (channelId) return { type: "channelLink", id: channelId };

  return parseAppUrl(raw) ? { type: "appLink", url: raw } : null;
};
