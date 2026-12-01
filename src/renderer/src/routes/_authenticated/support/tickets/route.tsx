import { Button } from "@components/Button";
import { SupportLayout } from "@components/Support/SupportLayout";
import { TicketList } from "@components/Support/TicketList";
import {
  ticketDividerLine,
  TicketSplitView
} from "@components/Support/TicketSplitView";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { Stack } from "@mutualzz/ui-web";
import { PlusIcon } from "@phosphor-icons/react";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
  useParams
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/support/tickets")({
  component: SupportTicketsLayout
});

function SupportTicketsLayout() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { ticketId } = useParams({ strict: false });
  const creating = useLocation({
    select: (location) => location.pathname.endsWith("/support/tickets/new")
  });
  const {
    data: tickets = [],
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage
  } = useSupportTickets();

  return (
    <SupportLayout
      title={t("support.myTickets")}
      maxWidth={1120}
      onBack={() => navigate({ to: "/support" })}
    >
      <TicketSplitView
        showDetail={!!ticketId || creating}
        list={
          <>
            <Stack
              direction="row"
              alignItems="center"
              flexShrink={0}
              css={{
                minHeight: 64,
                padding: "10px 14px",
                borderBottom: ticketDividerLine
              }}
            >
              <Button
                fullWidth
                variant="soft"
                color={creating ? "primary" : "neutral"}
                startDecorator={<PlusIcon weight="bold" />}
                onClick={() => navigate({ to: "/support/tickets/new" })}
              >
                {t("support.newTicket")}
              </Button>
            </Stack>
            <TicketList
              tickets={tickets}
              activeId={ticketId}
              loading={isLoading}
              hasMore={hasNextPage}
              loadingMore={isFetchingNextPage}
              loadingLabel={t("support.loadingTickets")}
              emptyLabel={t("support.noTickets")}
              loadMoreLabel={t("support.loadMore")}
              getStatusLabel={(ticket) => t(`support.status.${ticket.status}`)}
              getCaption={(ticket) =>
                t(`support.categories.${ticket.category}`)
              }
              onSelect={(ticket) =>
                navigate({
                  to: "/support/tickets/$ticketId",
                  params: { ticketId: ticket.id }
                })
              }
              onLoadMore={() => fetchNextPage()}
            />
          </>
        }
        detail={<Outlet />}
      />
    </SupportLayout>
  );
}
