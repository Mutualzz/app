import { Paper } from "@components/Paper";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  label: string;
  active: boolean;
  unread?: boolean;
  dimmed?: boolean;
  trailing?: ReactNode;
  onClick: () => void;
}

export const SidebarNavRow = ({
  icon,
  label,
  active,
  unread = false,
  dimmed = false,
  trailing,
  onClick
}: Props) => {
  const { theme } = useTheme();

  return (
    <Stack
      ml={1.5}
      mr={2.5}
      px={1.5}
      direction="column"
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onClick();
      }}
      css={{ cursor: "pointer", ...(dimmed && !active && { opacity: 0.5 }) }}
    >
      <Paper
        width="100%"
        direction="row"
        alignItems="center"
        borderRadius={6}
        px={1.5}
        py={0.5}
        minHeight={24}
        justifyContent="space-between"
        variant={active ? "soft" : "plain"}
        surfaceRole={active && theme.backgroundImageUrl ? "card" : undefined}
        color={active ? theme.typography.colors.primary : undefined}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          flex={1}
          minWidth={0}
        >
          <IconSlot size={14}>{icon}</IconSlot>
          <Typography
            level="label-sm"
            textColor="secondary"
            weight={unread || active ? 700 : 600}
            css={{ minWidth: 0 }}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {label}
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={1}>
          {trailing}
          <UnreadIndicator mentionCount={0} unread={unread && !active} />
        </Stack>
      </Paper>
    </Stack>
  );
};
