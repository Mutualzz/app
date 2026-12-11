import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  refreshStatusQueries,
  type StatusMaintenance
} from "@components/Status/statusApi";
import { useAppStore } from "@hooks/useStores";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { StaffStatusField } from "./StaffStatusField";

const DEFAULT_MINUTES = "15";
const MAX_MINUTES = 1440;

export const StaffMaintenanceCard = observer(
  ({ maintenance }: { maintenance: StatusMaintenance | null }) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { t } = useTranslation("staff");
    const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
    const [reason, setReason] = useState("");

    const minutesValue = Number(minutes);
    const validMinutes =
      Number.isInteger(minutesValue) &&
      minutesValue >= 1 &&
      minutesValue <= MAX_MINUTES;

    const startMutation = useMutation({
      mutationFn: () =>
        app.rest.post("/staff/status/maintenance", {
          minutes: minutesValue,
          reason: reason.trim() || null
        }),
      onSuccess: () => {
        toast.success(t("statusAdmin.maintenance.started"));
        setReason("");
        void refreshStatusQueries(queryClient);
      },
      onError: () => toast.error(t("statusAdmin.errors.generic"))
    });

    const endMutation = useMutation({
      mutationFn: () => app.rest.delete("/staff/status/maintenance"),
      onSuccess: () => {
        toast.success(t("statusAdmin.maintenance.ended"));
        void refreshStatusQueries(queryClient);
      },
      onError: () => toast.error(t("statusAdmin.errors.generic"))
    });

    return (
      <SettingsCard
        title={t("statusAdmin.maintenance.title")}
        description={t("statusAdmin.maintenance.description")}
      >
        {maintenance ? (
          <Stack direction="row" alignItems="center" gap={2}>
            <Typography level="body-sm" flex={1}>
              {t("statusAdmin.maintenance.running", {
                time: dayjs(maintenance.endsAt).format("h:mm A")
              })}
              {maintenance.reason ? ` · ${maintenance.reason}` : ""}
            </Typography>
            <Button
              color="danger"
              variant="soft"
              disabled={endMutation.isPending}
              onClick={() => endMutation.mutate()}
            >
              {t("statusAdmin.maintenance.end")}
            </Button>
          </Stack>
        ) : (
          <Stack direction="row" alignItems="flex-end" gap={2}>
            <Stack width={110}>
              <StaffStatusField label={t("statusAdmin.maintenance.minutes")}>
                <Input
                  type="number"
                  min={1}
                  max={MAX_MINUTES}
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  fullWidth
                />
              </StaffStatusField>
            </Stack>
            <StaffStatusField label={t("statusAdmin.maintenance.reason")}>
              <Input
                placeholder={t("statusAdmin.maintenance.reasonPlaceholder")}
                value={reason}
                maxLength={200}
                onChange={(event) => setReason(event.target.value)}
                fullWidth
              />
            </StaffStatusField>
            <Button
              disabled={!validMinutes || startMutation.isPending}
              onClick={() => startMutation.mutate()}
            >
              {t("statusAdmin.maintenance.start")}
            </Button>
          </Stack>
        )}
      </SettingsCard>
    );
  }
);
