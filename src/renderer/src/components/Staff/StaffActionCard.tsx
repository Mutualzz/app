import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffAction } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { describeStaffAction } from "./staffActionLabels";

interface Props {
  entry: APIStaffAction;
}

export const StaffActionCard = ({ entry }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");

  return (
    <Paper
      variant="soft"
      borderRadius={10}
      p={1.5}
      boxShadow="none !important"
      direction="row"
      spacing={1.25}
      alignItems="flex-start"
      elevation={app.settings?.preferEmbossed ? 1 : 0}
    >
      <ClockCounterClockwiseIcon
        size={16}
        css={{ marginTop: "0.2rem", flexShrink: 0, opacity: 0.6 }}
      />
      <Stack direction="column" spacing={0.1}>
        <Typography level="body-sm">
          <b>{entry.actor.globalName || entry.actor.username}</b>{" "}
          {describeStaffAction(entry.action, t)}
        </Typography>
        {entry.reason && (
          <Typography level="body-xs" textColor="muted">
            {entry.reason}
          </Typography>
        )}
        <Typography level="body-xs" textColor="muted">
          {dayjs(entry.createdAt).format("MMM D, YYYY h:mm A")}
        </Typography>
      </Stack>
    </Paper>
  );
};
