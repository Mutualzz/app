import { nameClipCss } from "@components/User/UserDisplayName";
import type { CSSObject } from "@emotion/react";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  accentColor?: string | null;
  onClick?: () => void;
}

const truncated: CSSObject = {
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
};

export const SettingsIdentityCard = ({
  icon,
  title,
  subtitle,
  accentColor,
  onClick
}: Props) => {
  const { theme } = useTheme();
  const cardStyles: CSSObject = {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(3),
    width: "100%",
    minWidth: 0,
    padding: theme.spacing(3),
    border: "none",
    borderRadius: 10,
    textAlign: "left",
    fontFamily: "inherit",
    color: "inherit",
    background: accentColor
      ? `linear-gradient(120deg, ${mixTransparent(accentColor, 35)}, transparent 75%)`
      : mixTransparent(typographyColorVar("primary"), 5)
  };

  const content = (
    <>
      {icon}
      <Stack direction="column" flex={1} minWidth={0}>
        <Typography
          level="body-md"
          fontWeight={700}
          css={{ ...truncated, ...nameClipCss }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography level="body-xs" textColor="muted" css={truncated}>
            {subtitle}
          </Typography>
        )}
      </Stack>
    </>
  );

  if (!onClick) return <div css={cardStyles}>{content}</div>;

  return (
    <button
      type="button"
      onClick={onClick}
      css={{
        ...cardStyles,
        cursor: "pointer",
        "&:hover": {
          backgroundColor: mixTransparent(typographyColorVar("primary"), 6)
        },
        "&:focus-visible": {
          outline: `2px solid ${themeColorVar("primary")}`,
          outlineOffset: -2
        }
      }}
    >
      {content}
    </button>
  );
};
