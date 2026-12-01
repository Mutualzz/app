import { Button } from "@components/Button";
import { NewTicketForm } from "@components/Support/NewTicketForm";
import { TicketPaneHeader } from "@components/Support/TicketPaneHeader";
import { TicketPlaceholder } from "@components/Support/TicketPlaceholder";
import { isTicketPending } from "@components/Support/supportTickets";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/support/tickets/new")({
  component: NewTicketRoute
});

function NewTicketRoute() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { data: tickets = [], isLoading } = useSupportTickets();
  const pendingTicket = tickets.find((ticket) =>
    isTicketPending(ticket.status)
  );

  const openTicket = (ticketId: string) =>
    navigate({
      to: "/support/tickets/$ticketId",
      params: { ticketId },
      replace: true
    });

  return (
    <>
      <TicketPaneHeader
        title={t("support.newTicket")}
        onBack={() => navigate({ to: "/support/tickets" })}
      />
      {pendingTicket ? (
        <TicketPlaceholder label={t("support.pendingTicketExists")}>
          <Button color="primary" onClick={() => openTicket(pendingTicket.id)}>
            {t("support.viewTicket")}
          </Button>
        </TicketPlaceholder>
      ) : (
        !isLoading && (
          <NewTicketForm onCreated={(ticket) => openTicket(ticket.id)} />
        )
      )}
    </>
  );
}
