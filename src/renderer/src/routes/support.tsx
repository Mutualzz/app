import { Button } from "@components/Button";
import { SupportFaq } from "@components/Support/SupportFaq";
import { SupportLayout } from "@components/Support/SupportLayout";
import { TicketRow } from "@components/Support/TicketRow";
import { isTicketPending } from "@components/Support/supportTickets";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { useAppStore } from "@hooks/useStores";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ChatsCircleIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/support")({
  component: observer(SupportPage)
});

const SUPPORT_EMAIL = "contact@mutualzz.com";

function SupportPage() {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const navigate = useNavigate();
  const isLoggedIn = !!app.token;
  const { data: tickets = [] } = useSupportTickets(
    isLoggedIn && !app.isAppLoading
  );
  const pendingTicket = isLoggedIn
    ? tickets.find((ticket) => isTicketPending(ticket.status))
    : undefined;

  const openLegalPage = (page: "privacy" | "tos") => {
    if (isElectron) {
      void window.api.shell.openExternal(`https://mutualzz.com/${page}`);
      return;
    }

    navigate({ to: `/${page}` });
  };

  return (
    <SupportLayout title={tSettings("helpAndSupport")} maxWidth={760}>
      <Stack
        direction="column"
        flex={1}
        minHeight={0}
        overflow="auto"
        css={{ gap: 32, padding: "36px 28px 24px" }}
      >
        <Stack
          direction="column"
          alignItems="center"
          flexShrink={0}
          css={{ gap: 12 }}
        >
          <Typography level="h3" textAlign="center">
            {t("support.pageTitle")}
          </Typography>
          <Typography
            level="body-md"
            textColor="secondary"
            textAlign="center"
            css={{ maxWidth: 460 }}
          >
            {t("support.pageIntro")}
          </Typography>
          <Stack
            direction="row"
            justifyContent="center"
            flexWrap="wrap"
            css={{ gap: 10, marginTop: 8 }}
          >
            {isLoggedIn ? (
              <>
                <Button
                  color="primary"
                  startDecorator={<PlusIcon weight="bold" />}
                  onClick={() => navigate({ to: "/support/tickets/new" })}
                >
                  {t("support.newTicket")}
                </Button>
                <Button
                  variant="soft"
                  startDecorator={<ChatsCircleIcon />}
                  onClick={() => navigate({ to: "/support/tickets" })}
                >
                  {t("support.myTickets")}
                </Button>
              </>
            ) : (
              <Button
                color="primary"
                onClick={() => navigate({ to: "/login" })}
              >
                {t("support.loginToContact")}
              </Button>
            )}
          </Stack>
        </Stack>

        {pendingTicket && (
          <Section title={t("support.yourOpenTicket")}>
            <div
              css={{
                borderRadius: 12,
                backgroundColor: mixTransparent(
                  typographyColorVar("primary"),
                  6
                )
              }}
            >
              <TicketRow
                ticket={pendingTicket}
                statusLabel={t(`support.status.${pendingTicket.status}`)}
                caption={t(`support.categories.${pendingTicket.category}`)}
                onClick={() =>
                  navigate({
                    to: "/support/tickets/$ticketId",
                    params: { ticketId: pendingTicket.id }
                  })
                }
              />
            </div>
          </Section>
        )}

        <Section title={t("support.faq")}>
          <SupportFaq />
        </Section>

        <Stack
          direction="column"
          alignItems="center"
          flexShrink={0}
          css={{ gap: 6, marginTop: "auto" }}
        >
          <Typography level="body-sm" textColor="muted" textAlign="center">
            {isLoggedIn
              ? t("support.contactEmailLoggedIn", { email: SUPPORT_EMAIL })
              : t("support.contactEmailGuest", { email: SUPPORT_EMAIL })}
          </Typography>
          <Stack direction="row" justifyContent="center" flexWrap="wrap">
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              onClick={() => openLegalPage("privacy")}
            >
              {t("support.privacyPolicy")}
            </Button>
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              onClick={() => openLegalPage("tos")}
            >
              {t("support.termsOfService")}
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </SupportLayout>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack direction="column" flexShrink={0} css={{ gap: 12 }}>
      <Typography level="title-md" fontWeight={700}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
}
