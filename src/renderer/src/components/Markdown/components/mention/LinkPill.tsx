import { Stack, useTheme } from "@mutualzz/ui-web";
import { type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { type RenderElementProps } from "slate-react";

export interface LinkPillSlateProps {
  attributes?: RenderElementProps["attributes"];
  children?: ReactNode;
}

interface Props extends LinkPillSlateProps {
  content: ReactNode;
  onOpen?: () => void;
  onContextMenu?: (event: MouseEvent) => void;
}

export const LinkPill = ({
  content,
  onOpen,
  onContextMenu,
  attributes,
  children
}: Props) => {
  const { theme } = useTheme();
  const isClickable = !!onOpen && !attributes;

  const open = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onOpen?.();
  };

  return (
    <Stack
      {...attributes}
      contentEditable={false}
      inline
      spacing={0.5}
      px={0.75}
      alignItems="center"
      role={isClickable ? "link" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={isClickable ? open : undefined}
      onContextMenu={isClickable ? onContextMenu : undefined}
      onKeyDown={
        isClickable
          ? (event) => {
              if (event.key === "Enter") open(event);
            }
          : undefined
      }
      css={{
        background: `${theme.colors.info}22`,
        borderRadius: 4,
        userSelect: "none",
        verticalAlign: -2.5,
        overflow: "hidden",
        ...(isClickable && {
          cursor: "pointer",
          "&:hover": { background: `${theme.colors.info}66` }
        })
      }}
    >
      {children}
      {content}
    </Stack>
  );
};
