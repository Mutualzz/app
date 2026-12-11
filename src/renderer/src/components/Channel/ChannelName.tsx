import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import type { ColorLike, TypographyColor } from "@mutualzz/ui-core";

interface Props {
  name: string | null | undefined;
  spaceId?: string | null;
  prefix?: string;
  textColor?: TypographyColor | ColorLike | "inherit";
}

export const ChannelName = ({
  name,
  spaceId,
  prefix,
  textColor = "inherit"
}: Props) => {
  if (!name) return null;

  return (
    <>
      {prefix}
      <MarkdownRenderer
        role="label"
        textColor={textColor}
        value={name}
        spaceId={spaceId}
      />
    </>
  );
};
