import { Tooltip } from "@components/Tooltip";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { type RenderElementProps } from "slate-react";

export interface LinkPillSlateProps {
  attributes?: RenderElementProps["attributes"];
  children?: ReactNode;
}

interface Props extends LinkPillSlateProps {
  content: ReactNode;
  tooltip?: ReactNode;
  onOpen?: () => void;
  onContextMenu?: (event: MouseEvent) => void;
}

export const LinkPill = ({
  content,
  tooltip,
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

  const pill = (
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
      {tooltip && attributes ? (
        <Tooltip content={tooltip}>
          <Stack inline spacing={0.5} alignItems="center">
            {content}
          </Stack>
        </Tooltip>
      ) : (
        content
      )}
    </Stack>
  );

  if (!tooltip || attributes) return pill;

  return <Tooltip content={tooltip}>{pill}</Tooltip>;
};
