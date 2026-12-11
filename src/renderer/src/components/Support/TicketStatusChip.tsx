import { mixTransparent, themeColorVar } from "@mutualzz/ui-core";
import type { SupportTicketStatus } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { ticketStatusColors } from "./supportTickets";

interface Props {
  status: SupportTicketStatus;
  label: string;
}

export const TicketStatusChip = ({ status, label }: Props) => {
  const color = themeColorVar(ticketStatusColors[status]);

  return (
    <span
      css={(theme) => ({
        display: "inline-flex",
        alignItems: "center",
        gap: theme.spacing(1.5),
        flexShrink: 0,
        padding: `${theme.spacing(0.5)} ${theme.spacing(2.25)} ${theme.spacing(0.5)} ${theme.spacing(1.75)}`,
        borderRadius: 999,
        backgroundColor: mixTransparent(color, 16)
      })}
    >
      <span
        aria-hidden
        css={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          backgroundColor: color
        }}
      />
      <Typography level="body-xs" fontWeight={600} whiteSpace="nowrap">
        {label}
      </Typography>
    </span>
  );
};
