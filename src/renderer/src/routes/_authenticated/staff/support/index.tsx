import { TicketPlaceholder } from "@components/Support/TicketPlaceholder";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/support/")({
  component: StaffSupportIndex
});

function StaffSupportIndex() {
  const { t } = useTranslation("staff");

  return <TicketPlaceholder label={t("support.selectTicket")} />;
}
