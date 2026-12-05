import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { Box, Stack, Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

export interface CustomFontRowAction {
  key: string;
  label: string;
  icon: ReactNode;
  color?: "neutral" | "danger";
  disabled?: boolean;
  alwaysVisible?: boolean;
  onClick: () => void;
}

interface Props {
  title: string;
  titleFontFamily?: string;
  titleNote?: string;
  detail?: string;
  selected: boolean;
  selectedBackground: string;
  hoverBackground: string;
  actions?: CustomFontRowAction[];
  onSelect?: () => void;
}

export const CustomFontRow = ({
  title,
  titleFontFamily,
  titleNote,
  detail,
  selected,
  selectedBackground,
  hoverBackground,
  actions = [],
  onSelect
}: Props) => (
  <Box
    px={1.25}
    py={1}
    borderRadius={8}
    onClick={onSelect}
    css={{
      cursor: onSelect ? "pointer" : "default",
      background: selected ? selectedBackground : undefined,
      "&:hover": {
        background: selected ? selectedBackground : hoverBackground
      },
      "&:hover .font-row-hover-action, &:focus-within .font-row-hover-action": {
        opacity: 1
      }
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      spacing={1}
    >
      <Typography
        level="body-sm"
        fontWeight={selected ? 700 : 500}
        css={{
          minWidth: 0,
          flex: 1,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          ...(titleFontFamily ? { fontFamily: titleFontFamily } : {})
        }}
      >
        {title}
        {titleNote && (
          <Typography
            as="span"
            level="body-xs"
            textColor="muted"
            fontWeight={400}
            css={{ marginLeft: 6 }}
          >
            ({titleNote})
          </Typography>
        )}
      </Typography>
      {detail && (
        <Typography
          level="body-xs"
          css={{
            opacity: 0.55,
            minWidth: 0,
            maxWidth: "50%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
        >
          {detail}
        </Typography>
      )}
      {actions.length > 0 && (
        <Stack
          direction="row"
          alignItems="center"
          css={{ flexShrink: 0, marginBlock: -6 }}
        >
          {actions.map((action) => (
            <Tooltip key={action.key} content={action.label} placement="top">
              <IconButton
                size="sm"
                variant="plain"
                color={action.color}
                aria-label={action.label}
                disabled={action.disabled}
                className={
                  action.alwaysVisible ? undefined : "font-row-hover-action"
                }
                css={
                  action.alwaysVisible
                    ? undefined
                    : {
                        opacity: selected ? 1 : 0,
                        transition: "opacity 0.15s ease"
                      }
                }
                onClick={(event) => {
                  event.stopPropagation();
                  action.onClick();
                }}
              >
                {action.icon}
              </IconButton>
            </Tooltip>
          ))}
        </Stack>
      )}
    </Stack>
  </Box>
);
