import { ChannelName } from "@components/Channel/ChannelName";
import type { ColorLike, TypographyColor } from "@mutualzz/ui-core";

const NAME_PLACEHOLDER = "\u{E000}";

interface Props {
  format: (name: string) => string;
  name: string | null | undefined;
  spaceId?: string | null;
  textColor?: TypographyColor | ColorLike | "inherit";
}

export const ChannelNameInText = ({
  format,
  name,
  spaceId,
  textColor
}: Props) => {
  const [before, ...rest] = format(NAME_PLACEHOLDER).split(NAME_PLACEHOLDER);

  return (
    <>
      {before}
      {rest.length > 0 && (
        <ChannelName name={name} spaceId={spaceId} textColor={textColor} />
      )}
      {rest.join("")}
    </>
  );
};
