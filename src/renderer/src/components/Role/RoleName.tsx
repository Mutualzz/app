import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { getDisplayNameCss } from "@components/Profile/shared/ProfileDisplayName";
import type { APIDisplayNameStyle } from "@mutualzz/types";
import type { ColorLike, TypographyColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { stripRoleNameStyleTags } from "@mutualzz/validators";

interface Props {
  name: string | null | undefined;
  spaceId?: string | null;
  textColor?: TypographyColor | ColorLike | "inherit";
  nameStyle?: APIDisplayNameStyle | null;
  prefix?: string;
}

export const RoleName = ({
  name,
  spaceId,
  textColor = "inherit",
  nameStyle,
  prefix
}: Props) => {
  const { theme } = useTheme();

  if (!name) return null;

  const rendered = (
    <>
      {prefix}
      <MarkdownRenderer
        role="label"
        textColor={textColor}
        value={stripRoleNameStyleTags(name)}
        spaceId={spaceId}
      />
    </>
  );

  if (!nameStyle) return rendered;

  return (
    <span css={getDisplayNameCss(nameStyle, theme, { animateOnHover: true })}>
      {rendered}
    </span>
  );
};
