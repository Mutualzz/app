import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { TicketMessages } from "@components/Support/TicketMessages";
import { TicketPaneHeader } from "@components/Support/TicketPaneHeader";
import { TicketPlaceholder } from "@components/Support/TicketPlaceholder";
import { TicketReplyBox } from "@components/Support/TicketReplyBox";
import { ticketDividerLine } from "@components/Support/TicketSplitView";
import { TicketStatusChip } from "@components/Support/TicketStatusChip";
import { isTicketPending } from "@components/Support/supportTickets";
import {
  useReplyToTicket,
  useSupportTicket
} from "@components/Support/useSupportTickets";
import { useTicketDraft } from "@components/Support/useTicketDraft";
import { Stack, Typography } from "@mutualzz/ui-web";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  "/_authenticated/support/tickets/$ticketId"
)({
  component: SupportTicketRoute
});

function SupportTicketRoute() {
  const { ticketId } = Route.useParams();

  return <SupportTicket key={ticketId} ticketId={ticketId} />;
}

function SupportTicket({ ticketId }: { ticketId: string }) {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const navigate = useNavigate();
  const [draft, setDraft] = useTicketDraft(`user:${ticketId}`);
  const { data: ticket, isError } = useSupportTicket(ticketId);
  const { mutate: sendReply, isPending: sending } = useReplyToTicket(
    ticketId,
    () => setDraft("")
  );

  const goBack = () => navigate({ to: "/support/tickets" });

  if (!ticket)
    return (
      <>
        <TicketPaneHeader title={t("support.myTickets")} onBack={goBack} />
        {isError ? (
          <TicketPlaceholder label={t("support.ticketLoadFailed")} />
        ) : (
          <div css={(theme) => ({ padding: theme.spacing(5) })}>
            <ListSkeleton
              label={t("support.loading")}
              count={3}
              lines={3}
              leading="avatar"
            />
          </div>
        )}
      </>
    );

  const categoryLabel = t(`support.categories.${ticket.category}`);
  const openedLabel = t("support.openedAt", {
    date: dayjs(ticket.createdAt).format("MMM D, YYYY")
  });

  return (
    <>
      <TicketPaneHeader
        title={ticket.subject}
        subtitle={`${categoryLabel} · ${openedLabel}`}
        trailing={
          <TicketStatusChip
            status={ticket.status}
            label={t(`support.status.${ticket.status}`)}
          />
        }
        onBack={goBack}
      />

      <TicketMessages
        messages={ticket.messages}
        viewer="user"
        getAuthorName={(message) =>
          message.isStaff
            ? t("support.staffLabel")
            : message.author.globalName || message.author.username
        }
      />

      {isTicketPending(ticket.status) ? (
        <TicketReplyBox
          value={draft}
          sending={sending}
          placeholder={t("support.writeReply")}
          sendLabel={t("support.sendReply")}
          sendingLabel={tSettings("account.sending")}
          onChange={setDraft}
          onSend={sendReply}
        />
      ) : (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          flexShrink={0}
          gap={3}
          p={3.5}
          css={{ borderTop: ticketDividerLine }}
        >
          <Typography level="body-sm" textColor="muted">
            {t("support.ticketClosedHint")}
          </Typography>
          <Button
            variant="soft"
            onClick={() => navigate({ to: "/support/tickets/new" })}
          >
            {t("support.newTicket")}
          </Button>
        </Stack>
      )}
    </>
  );
}
