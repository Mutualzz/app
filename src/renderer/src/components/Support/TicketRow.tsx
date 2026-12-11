import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import type { APISupportTicket } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import dayjs from "dayjs";
import { ticketCategoryIcons } from "./supportTickets";
import { TicketStatusChip } from "./TicketStatusChip";

interface Props {
  ticket: APISupportTicket;
  active?: boolean;
  statusLabel: string;
  caption: string;
  onClick: () => void;
}

export const TicketRow = ({
  ticket,
  active = false,
  statusLabel,
  caption,
  onClick
}: Props) => {
  const CategoryIcon = ticketCategoryIcons[ticket.category];
  const tint = mixTransparent(themeColorVar("primary"), 16);

  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      css={(theme) => ({
        appearance: "none",
        border: "none",
        width: "100%",
        minWidth: 0,
        flexShrink: 0,
        display: "flex",
        alignItems: "flex-start",
        gap: theme.spacing(3),
        padding: theme.spacing(2.5),
        borderRadius: 12,
        textAlign: "left",
        fontFamily: "inherit",
        color: typographyColorVar("primary"),
        cursor: "pointer",
        backgroundColor: active ? tint : "transparent",
        transition: "background-color 0.12s ease",
        "&:hover": {
          backgroundColor: active
            ? tint
            : mixTransparent(typographyColorVar("primary"), 8)
        },
        "&:focus-visible": {
          outline: `2px solid ${themeColorVar("primary")}`,
          outlineOffset: -2
        }
      })}
    >
      <span
        aria-hidden
        css={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          width: 36,
          height: 36,
          borderRadius: 10,
          fontSize: 19,
          color: active ? themeColorVar("primary") : "inherit",
          backgroundColor: mixTransparent(
            active ? themeColorVar("primary") : typographyColorVar("primary"),
            active ? 22 : 8
          )
        }}
      >
        <CategoryIcon weight={active ? "fill" : "regular"} />
      </span>
      <span
        css={(theme) => ({
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          flex: 1,
          minWidth: 0,
          gap: theme.spacing(1.25)
        })}
      >
        <Typography
          level="body-sm"
          fontWeight={active ? 700 : 600}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          css={{ maxWidth: "100%" }}
        >
          {ticket.subject}
        </Typography>
        <Typography
          level="body-xs"
          textColor="muted"
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          css={{ maxWidth: "100%" }}
        >
          {caption} · {dayjs(ticket.lastMessageAt).fromNow()}
        </Typography>
        <TicketStatusChip status={ticket.status} label={statusLabel} />
      </span>
    </button>
  );
};
