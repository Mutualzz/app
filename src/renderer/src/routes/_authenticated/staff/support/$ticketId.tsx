import { ListSkeleton } from "@components/Skeletons";
import { StaffTicketDetails } from "@components/Staff/support/StaffTicketDetails";
import {
  useStaffTicket,
  useStaffTicketReply
} from "@components/Staff/support/useStaffTickets";
import { TicketMessages } from "@components/Support/TicketMessages";
import { TicketPaneHeader } from "@components/Support/TicketPaneHeader";
import { TicketPlaceholder } from "@components/Support/TicketPlaceholder";
import { TicketReplyBox } from "@components/Support/TicketReplyBox";
import { isTicketPending } from "@components/Support/supportTickets";
import { useTicketDraft } from "@components/Support/useTicketDraft";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { useMediaQuery } from "@react-hookz/web";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/support/$ticketId")(
  {
    component: StaffTicketRoute
  }
);

function StaffTicketRoute() {
  const { ticketId } = Route.useParams();

  return <StaffTicket key={ticketId} ticketId={ticketId} />;
}

function StaffTicket({ ticketId }: { ticketId: string }) {
  const { t } = useTranslation("staff");
  const { theme } = useTheme();
  const navigate = useNavigate();
  const compact =
    useMediaQuery(theme.breakpoints.down("lg").replace("@media", "")) ?? false;
  const [draft, setDraft] = useTicketDraft(`staff:${ticketId}`);
  const { data: ticket, isError } = useStaffTicket(ticketId);
  const { mutate: sendReply, isPending: sending } = useStaffTicketReply(
    ticketId,
    () => setDraft("")
  );

  const goBack = () => navigate({ to: "/staff/support" });

  if (!ticket)
    return (
      <>
        <TicketPaneHeader title={t("nav.support")} onBack={goBack} />
        {isError ? (
          <TicketPlaceholder label={t("support.loadFailed")} />
        ) : (
          <div css={{ padding: 20 }}>
            <ListSkeleton
              label={t("support.loadingTicket")}
              count={4}
              lines={3}
              leading="avatar"
            />
          </div>
        )}
      </>
    );

  return (
    <Stack
      direction={compact ? "column" : "row"}
      flex={1}
      minWidth={0}
      minHeight={0}
    >
      {compact && (
        <>
          <TicketPaneHeader title={ticket.subject} onBack={goBack} />
          <StaffTicketDetails ticket={ticket} compact />
        </>
      )}
      <Stack direction="column" flex={1} minWidth={0} minHeight={0}>
        {!compact && (
          <TicketPaneHeader title={ticket.subject} onBack={goBack} />
        )}
        <TicketMessages
          messages={ticket.messages}
          viewer="staff"
          getAuthorName={(message) => {
            const name = message.author.globalName || message.author.username;
            return message.isStaff ? `${name} (${t("support.staff")})` : name;
          }}
        />
        {isTicketPending(ticket.status) && (
          <TicketReplyBox
            value={draft}
            sending={sending}
            placeholder={t("support.replyPlaceholder")}
            sendLabel={t("support.sendReply")}
            sendingLabel={t("support.sending")}
            onChange={setDraft}
            onSend={sendReply}
          />
        )}
      </Stack>
      {!compact && <StaffTicketDetails ticket={ticket} compact={false} />}
    </Stack>
  );
}
