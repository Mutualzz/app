import { Button } from "@components/Button";
import { ticketDividerLine } from "@components/Support/TicketSplitView";
import { TicketStatusChip } from "@components/Support/TicketStatusChip";
import { isTicketPending } from "@components/Support/supportTickets";
import { useAppStore } from "@hooks/useStores";
import type { APISupportTicketDetail } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useStaffTicketUpdate } from "./useStaffTickets";

interface Props {
  ticket: APISupportTicketDetail;
  compact: boolean;
}

interface DetailRowProps {
  label: string;
  children: ReactNode;
}

const DETAILS_WIDTH = 230;

const DetailRow = ({ label, children }: DetailRowProps) => (
  <Stack
    direction="column"
    alignItems="flex-start"
    flexShrink={0}
    gap={0.75}
    css={{ maxWidth: "100%" }}
  >
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </Stack>
);

const DetailText = ({ children }: { children: ReactNode }) => (
  <Typography level="body-sm" css={{ overflowWrap: "anywhere" }}>
    {children}
  </Typography>
);

export const StaffTicketDetails = observer(({ ticket, compact }: Props) => {
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { mutate: updateTicket, isPending: updating } = useStaffTicketUpdate(
    ticket.id
  );

  const accountId = app.account?.id;
  const assignedToMe = !!accountId && ticket.assignedTo?.id === accountId;
  const platform = [
    ticket.platform,
    ticket.appVersion && `v${ticket.appVersion}`
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Stack
      role="group"
      aria-label={t("support.details.title")}
      direction={compact ? "row" : "column"}
      flexWrap={compact ? "wrap" : "nowrap"}
      alignItems={compact ? "center" : "stretch"}
      flexShrink={0}
      width={compact ? "100%" : DETAILS_WIDTH}
      minHeight={0}
      overflow={compact ? "visible" : "auto"}
      rowGap={compact ? 2.5 : 4}
      columnGap={compact ? 5.5 : 4}
      py={compact ? 3 : 4.5}
      px={compact ? 5 : 4.5}
      css={{
        borderLeft: compact ? "none" : ticketDividerLine,
        borderBottom: compact ? ticketDividerLine : "none"
      }}
    >
      <DetailRow label={t("support.details.user")}>
        <DetailText>
          {ticket.user.globalName && <b>{ticket.user.globalName} </b>}@
          {ticket.user.username}
        </DetailText>
      </DetailRow>
      <DetailRow label={t("support.details.status")}>
        <TicketStatusChip
          status={ticket.status}
          label={t(`support.status.${ticket.status}`)}
        />
      </DetailRow>
      <DetailRow label={t("support.details.category")}>
        <DetailText>
          {tCommon(`support.categories.${ticket.category}`)}
        </DetailText>
      </DetailRow>
      {platform && (
        <DetailRow label={t("support.details.platform")}>
          <DetailText>{platform}</DetailText>
        </DetailRow>
      )}
      <DetailRow label={t("support.details.opened")}>
        <DetailText>
          {dayjs(ticket.createdAt).format("MMM D, YYYY h:mm A")}
        </DetailText>
      </DetailRow>
      <DetailRow label={t("support.details.assignee")}>
        <DetailText>
          {ticket.assignedTo
            ? ticket.assignedTo.globalName || ticket.assignedTo.username
            : t("support.unassigned")}
        </DetailText>
      </DetailRow>

      <Stack
        direction={compact ? "row" : "column"}
        flexWrap="wrap"
        flexShrink={0}
        gap={2}
      >
        {accountId && (
          <Button
            size="sm"
            variant="soft"
            color="neutral"
            disabled={updating}
            onClick={() =>
              updateTicket({ assignedToId: assignedToMe ? null : accountId })
            }
          >
            {assignedToMe ? t("support.unassign") : t("support.assignToMe")}
          </Button>
        )}
        {isTicketPending(ticket.status) && (
          <>
            <Button
              size="sm"
              variant="soft"
              color="success"
              disabled={updating}
              onClick={() => updateTicket({ status: "resolved" })}
            >
              {t("support.resolve")}
            </Button>
            <Button
              size="sm"
              variant="soft"
              color="danger"
              disabled={updating}
              onClick={() => updateTicket({ status: "closed" })}
            >
              {t("support.close")}
            </Button>
          </>
        )}
      </Stack>
    </Stack>
  );
});
