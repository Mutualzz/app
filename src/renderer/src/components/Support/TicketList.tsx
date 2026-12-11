import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import type { APISupportTicket } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { TicketRow } from "./TicketRow";

interface Props {
  tickets: APISupportTicket[];
  activeId?: string;
  loading: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  loadingLabel: string;
  emptyLabel: string;
  loadMoreLabel: string;
  getStatusLabel: (ticket: APISupportTicket) => string;
  getCaption: (ticket: APISupportTicket) => string;
  onSelect: (ticket: APISupportTicket) => void;
  onLoadMore: () => void;
}

export const TicketList = ({
  tickets,
  activeId,
  loading,
  hasMore,
  loadingMore,
  loadingLabel,
  emptyLabel,
  loadMoreLabel,
  getStatusLabel,
  getCaption,
  onSelect,
  onLoadMore
}: Props) => (
  <Stack
    direction="column"
    flex={1}
    minHeight={0}
    overflow="auto"
    p={2.5}
    gap={0.5}
  >
    {loading && (
      <ListSkeleton label={loadingLabel} count={5} leading="icon" lines={2} />
    )}

    {!loading && tickets.length === 0 && (
      <Typography
        level="body-sm"
        textColor="muted"
        textAlign="center"
        py={6}
        px={3}
      >
        {emptyLabel}
      </Typography>
    )}

    {tickets.map((ticket) => (
      <TicketRow
        key={ticket.id}
        ticket={ticket}
        active={ticket.id === activeId}
        statusLabel={getStatusLabel(ticket)}
        caption={getCaption(ticket)}
        onClick={() => onSelect(ticket)}
      />
    ))}

    {hasMore && (
      <Button
        size="sm"
        variant="soft"
        color="neutral"
        disabled={loadingMore}
        onClick={onLoadMore}
        css={(theme) => ({
          alignSelf: "center",
          marginTop: theme.spacing(2),
          flexShrink: 0
        })}
      >
        {loadingMore ? loadingLabel : loadMoreLabel}
      </Button>
    )}
  </Stack>
);
