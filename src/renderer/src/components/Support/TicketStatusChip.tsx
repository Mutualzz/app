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
      css={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        flexShrink: 0,
        padding: "2px 9px 2px 7px",
        borderRadius: 999,
        backgroundColor: mixTransparent(color, 16)
      }}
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
