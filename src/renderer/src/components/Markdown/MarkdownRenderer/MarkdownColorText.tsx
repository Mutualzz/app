import { Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";
import {
  MarkdownColorContext,
  useInsideTextClipEffect
} from "./MarkdownColor.context";

interface Props {
  hex: string;
  whiteSpace: "inherit" | "pre-wrap";
  level?: any;
  typographyProps: Record<string, any>;
  children: ReactNode;
}

export const MarkdownColorText = ({
  hex,
  whiteSpace,
  level,
  typographyProps,
  children
}: Props) => {
  const insideClipEffect = useInsideTextClipEffect();

  if (insideClipEffect) return <>{children}</>;

  return (
    <Typography
      whiteSpace={whiteSpace}
      fontSize={level ? undefined : "inherit"}
      level={level}
      {...typographyProps}
      textColor={hex as any}
      css={{ color: hex }}
    >
      <MarkdownColorContext value={hex}>{children}</MarkdownColorContext>
    </Typography>
  );
};
