import { TicketPlaceholder } from "@components/Support/TicketPlaceholder";
import { useIsTicketViewNarrow } from "@components/Support/TicketSplitView";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { useAppStore } from "@hooks/useStores";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/support/tickets/")({
  component: SupportTicketsIndex
});

function SupportTicketsIndex() {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const navigate = useNavigate();
  const narrow = useIsTicketViewNarrow();
  const { data: tickets = [], isSuccess } = useSupportTickets();
  const firstTicketId = tickets[0]?.id;

  useEffect(() => {
    if (narrow || !isSuccess) return;

    app.navigation.replaceNextRecord();
    if (firstTicketId)
      navigate({
        to: "/support/tickets/$ticketId",
        params: { ticketId: firstTicketId },
        replace: true
      });
    else navigate({ to: "/support/tickets/new", replace: true });
  }, [app, navigate, narrow, isSuccess, firstTicketId]);

  return <TicketPlaceholder label={t("support.selectTicket")} />;
}
