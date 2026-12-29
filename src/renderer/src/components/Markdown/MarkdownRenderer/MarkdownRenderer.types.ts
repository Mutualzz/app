import type { CSSObject } from "@emotion/react";
import type {
  ColorLike,
  Responsive,
  TypographyColor,
  TypographyLevel
} from "@mutualzz/ui-core";
import { type TypographyProps } from "@mutualzz/ui-web";

export type RendererRole = "chat" | "channel" | "profile" | "preview" | "label";

export interface MarkdownRendererProps extends TypographyProps {
  value: string;

  textColor?: Responsive<TypographyColor | ColorLike | "inherit">;

  level?: Responsive<TypographyLevel | "inherit">;

  css?: CSSObject;

  enlargeEmojiOnly?: boolean;

  role?: RendererRole;

  spaceId?: string | null;

  channelId?: string | null;
}
