import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppStore } from "@hooks/useStores";
import type { APILinkSignal } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const LINK_SIGNALS_KEY = ["staff-link-signals"] as const;

const DATE_FORMAT = "MMM D, YYYY h:mm A";

export const linkSignalKey = (signal: {
  subjectType: string;
  subjectId: string;
}) => [...LINK_SIGNALS_KEY, signal.subjectType, signal.subjectId];

interface LinkSignalCardProps {
  signal: APILinkSignal;
  header?: ReactNode;
  onOpen?: () => void;
}

export const LinkSignalCard = ({
  signal,
  header,
  onOpen
}: LinkSignalCardProps) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const { mutate: markReviewed, isPending } = useMutation({
    mutationFn: () =>
      app.rest.put<APILinkSignal>(
        `/staff/child-safety/link-signals/${signal.subjectType}/${signal.subjectId}/review`,
        {}
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(linkSignalKey(signal), updated);
      queryClient.invalidateQueries({ queryKey: LINK_SIGNALS_KEY });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      toast.success(t("linkSignals.markedReviewed"));
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : t("linkSignals.errorUpdate")
      )
  });

  const percent = Math.round(signal.ratio * 100);
  const statKey =
    signal.subjectType === "space"
      ? "linkSignals.messageStats"
      : "linkSignals.postStats";

  return (
    <Paper
      variant="soft"
      borderRadius={10}
      p={1.5}
      boxShadow="none !important"
      direction="column"
      spacing={0.5}
      elevation={embossed ? 1 : 0}
      css={onOpen ? { cursor: "pointer" } : undefined}
      onClick={onOpen}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
        spacing={1}
      >
        <Stack direction="column" spacing={0.25} minWidth={0}>
          {header ?? (
            <Typography level="body-sm" fontWeight={700}>
              {t("linkSignals.title")}
            </Typography>
          )}
          <Typography level="body-sm">
            {t(statKey, {
              count: signal.bareLinkCount,
              total: signal.total,
              percent
            })}
          </Typography>
          {signal.authors !== null && (
            <Typography level="body-xs" textColor="muted">
              {t("linkSignals.authors", { count: signal.authors })}
            </Typography>
          )}
          {signal.topDomains.length > 0 && (
            <Typography level="body-xs" textColor="muted">
              {t("linkSignals.domains", {
                domains: signal.topDomains
                  .map((entry) => `${entry.domain} (${entry.count})`)
                  .join(", ")
              })}
            </Typography>
          )}
          <Typography level="body-xs" textColor="muted">
            {t("linkSignals.updated", {
              date: dayjs(signal.computedAt).format(DATE_FORMAT)
            })}
            {signal.firstFlaggedAt &&
              ` · ${t("linkSignals.flaggedSince", {
                date: dayjs(signal.firstFlaggedAt).format(DATE_FORMAT)
              })}`}
          </Typography>
          {signal.reviewedAt && (
            <Typography level="body-xs" textColor="muted">
              {t("linkSignals.reviewedBy", {
                name:
                  signal.reviewedBy?.globalName ||
                  signal.reviewedBy?.username ||
                  "?",
                date: dayjs(signal.reviewedAt).format(DATE_FORMAT)
              })}
            </Typography>
          )}
        </Stack>

        <Stack direction="column" spacing={0.5} alignItems="flex-end">
          <Typography
            level="body-xs"
            fontWeight={700}
            color={signal.flagged ? "danger" : undefined}
            textColor={signal.flagged ? undefined : "muted"}
            css={{ textTransform: "uppercase", whiteSpace: "nowrap" }}
          >
            {signal.flagged ? `${percent}%` : t("linkSignals.notFlagged")}
          </Typography>
          {signal.flagged && !signal.reviewedAt && (
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              disabled={isPending}
              onClick={(event) => {
                event.stopPropagation();
                markReviewed();
              }}
            >
              {t("linkSignals.markReviewed")}
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
};
