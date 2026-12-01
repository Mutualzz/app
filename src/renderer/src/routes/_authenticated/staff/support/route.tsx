import { Paper } from "@components/Paper";
import { SettingsTabs } from "@components/Settings/SettingsTabs";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { useStaffTickets } from "@components/Staff/support/useStaffTickets";
import { TicketList } from "@components/Support/TicketList";
import {
  ticketDividerLine,
  TicketSplitView
} from "@components/Support/TicketSplitView";
import {
  ticketCategories,
  ticketStatuses
} from "@components/Support/supportTickets";
import { useAppStore } from "@hooks/useStores";
import type {
  SupportTicketCategory,
  SupportTicketStatus
} from "@mutualzz/types";
import { Option, Select, Stack } from "@mutualzz/ui-web";
import { LifebuoyIcon } from "@phosphor-icons/react";
import {
  createFileRoute,
  Outlet,
  useNavigate,
  useParams
} from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/support")({
  component: observer(StaffSupportLayout)
});

const ANY = "any";

type StatusFilter = SupportTicketStatus | typeof ANY;
type CategoryFilter = SupportTicketCategory | typeof ANY;

function StaffSupportLayout() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");
  const { ticketId } = useParams({ strict: false });
  const [status, setStatus] = useState<StatusFilter>("open");
  const [category, setCategory] = useState<CategoryFilter>(ANY);

  const {
    data: tickets = [],
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage
  } = useStaffTickets({
    status: status === ANY ? undefined : status,
    category: category === ANY ? undefined : category
  });

  return (
    <Stack
      flex={1}
      height="100%"
      overflow="hidden"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={t("nav.support")}
        icon={<LifebuoyIcon size={22} weight="fill" />}
      />

      <Paper
        flex={1}
        direction="column"
        width="100%"
        minHeight={0}
        overflow="hidden"
        elevation={app.settings?.preferEmbossed ? 2 : 0}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          flexShrink={0}
          css={{
            gap: 10,
            padding: "10px 14px",
            borderBottom: ticketDividerLine
          }}
        >
          <SettingsTabs<StatusFilter>
            label={t("support.details.status")}
            current={status}
            onChange={setStatus}
            tabs={[
              ...ticketStatuses.map((value) => ({
                id: value,
                label: t(`support.status.${value}`)
              })),
              { id: ANY, label: t("support.anyStatus") }
            ]}
          />
          <Select
            size="sm"
            value={category}
            onValueChange={(value) => setCategory(value as CategoryFilter)}
          >
            <Option value={ANY}>{t("support.anyCategory")}</Option>
            {ticketCategories.map((value) => (
              <Option key={value} value={value}>
                {tCommon(`support.categories.${value}`)}
              </Option>
            ))}
          </Select>
        </Stack>

        <TicketSplitView
          showDetail={!!ticketId}
          list={
            <TicketList
              tickets={tickets}
              activeId={ticketId}
              loading={isLoading}
              hasMore={hasNextPage}
              loadingMore={isFetchingNextPage}
              loadingLabel={t("home.loading")}
              emptyLabel={t("support.empty")}
              loadMoreLabel={t("home.loadMore")}
              getStatusLabel={(ticket) => t(`support.status.${ticket.status}`)}
              getCaption={(ticket) =>
                `@${ticket.user.username} · ${tCommon(
                  `support.categories.${ticket.category}`
                )}`
              }
              onSelect={(ticket) =>
                navigate({
                  to: "/staff/support/$ticketId",
                  params: { ticketId: ticket.id }
                })
              }
              onLoadMore={() => fetchNextPage()}
            />
          }
          detail={<Outlet />}
        />
      </Paper>
    </Stack>
  );
}
