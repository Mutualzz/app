import { getDisplayNameCss } from "@components/Profile/shared/ProfileDisplayName";
import { useGoogleFont } from "@hooks/useGoogleFont";
import type { APIDisplayNameStyle } from "@mutualzz/types";
import type { CSSObject } from "@emotion/react";
import { useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";

export const nameClipCss: CSSObject = {
  paddingBlock: "0.35em",
  marginBlock: "-0.35em"
};

interface NameStyleSource {
  displayNameStyle?: APIDisplayNameStyle | null;
}

export const resolveNameStyle = (
  member: NameStyleSource | null | undefined,
  user: NameStyleSource | null | undefined
) => member?.displayNameStyle ?? user?.displayNameStyle ?? null;

export const withRoleNameStyle = (
  roleStyle: APIDisplayNameStyle | null | undefined,
  userStyle: APIDisplayNameStyle | null | undefined,
  overrideMemberStyle = false
): APIDisplayNameStyle | null => {
  if (!roleStyle) return userStyle ?? null;
  if (!userStyle) return roleStyle;

  if (overrideMemberStyle)
    return { ...roleStyle, font: userStyle.font ?? roleStyle.font };

  return {
    color: userStyle.color ?? roleStyle.color,
    font: userStyle.font ?? roleStyle.font,
    effect: userStyle.effect ?? roleStyle.effect,
    effectColor: userStyle.effect
      ? userStyle.effectColor
      : roleStyle.effectColor
  };
};

interface Props {
  userId?: string | null;
  nameStyle?: APIDisplayNameStyle | null;
  fallbackColor?: string | null;
  children: ReactNode;
}

export const UserDisplayName = observer(
  ({ userId, nameStyle, fallbackColor, children }: Props) => {
    const { theme } = useTheme();
    const { fontFamily } = useGoogleFont(nameStyle?.font, userId);

    if (!nameStyle) return <>{children}</>;

    return (
      <span
        css={{
          fontFamily,
          ...getDisplayNameCss(nameStyle, theme, {
            animateOnHover: true,
            fallbackColor
          })
        }}
      >
        {children}
      </span>
    );
  }
);
