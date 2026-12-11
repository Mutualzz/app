import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  INCIDENT_IMPACTS,
  INCIDENT_STATUSES,
  type IncidentImpact,
  type IncidentStatus,
  refreshStatusQueries,
  type StatusMonitor
} from "@components/Status/statusApi";
import { MONITOR_NAME_KEYS } from "@components/Status/StatusMonitorRow";
import { useAppStore } from "@hooks/useStores";
import {
  Checkbox,
  Input,
  Option,
  Select,
  Stack,
  Textarea
} from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { StaffStatusField } from "./StaffStatusField";

const OPEN_STATUSES = INCIDENT_STATUSES.filter(
  (status) => status !== "resolved"
);

export const StaffIncidentComposer = observer(
  ({ monitors }: { monitors: StatusMonitor[] }) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const [title, setTitle] = useState("");
    const [impact, setImpact] = useState<IncidentImpact>("minor");
    const [status, setStatus] = useState<IncidentStatus>("investigating");
    const [message, setMessage] = useState("");
    const [monitorIds, setMonitorIds] = useState<string[]>([]);

    const canPost = title.trim().length > 0 && message.trim().length > 0;

    const postMutation = useMutation({
      mutationFn: () =>
        app.rest.post("/staff/status/incidents", {
          title: title.trim(),
          impact,
          status,
          body: message.trim(),
          monitorIds
        }),
      onSuccess: () => {
        toast.success(t("statusAdmin.incidents.posted"));
        setTitle("");
        setMessage("");
        setMonitorIds([]);
        setImpact("minor");
        setStatus("investigating");
        void refreshStatusQueries(queryClient);
      },
      onError: () => toast.error(t("statusAdmin.errors.generic"))
    });

    const toggleMonitor = (monitorId: string) =>
      setMonitorIds((current) =>
        current.includes(monitorId)
          ? current.filter((id) => id !== monitorId)
          : [...current, monitorId]
      );

    return (
      <SettingsCard
        title={t("statusAdmin.incidents.new")}
        description={t("statusAdmin.incidents.newDescription")}
      >
        <StaffStatusField label={t("statusAdmin.incidents.title")}>
          <Input
            value={title}
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            fullWidth
          />
        </StaffStatusField>
        <Stack direction="row" gap={2}>
          <StaffStatusField label={t("statusAdmin.incidents.impact")}>
            <Select
              value={impact}
              onValueChange={(value) => setImpact(value as IncidentImpact)}
            >
              {INCIDENT_IMPACTS.map((option) => (
                <Option key={option} value={option}>
                  {tCommon(`statusPage.impact.${option}`)}
                </Option>
              ))}
            </Select>
          </StaffStatusField>
          <StaffStatusField label={t("statusAdmin.incidents.status")}>
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as IncidentStatus)}
            >
              {OPEN_STATUSES.map((option) => (
                <Option key={option} value={option}>
                  {tCommon(`statusPage.incidentStatus.${option}`)}
                </Option>
              ))}
            </Select>
          </StaffStatusField>
        </Stack>
        <StaffStatusField label={t("statusAdmin.incidents.message")}>
          <Textarea
            value={message}
            maxLength={2000}
            rows={4}
            onChange={(event) => setMessage(event.target.value)}
          />
        </StaffStatusField>
        {monitors.length > 0 && (
          <StaffStatusField label={t("statusAdmin.incidents.affected")}>
            <Stack direction="row" gap={2} css={{ flexWrap: "wrap" }}>
              {monitors.map((monitor) => {
                const nameKey =
                  MONITOR_NAME_KEYS[
                    monitor.id as keyof typeof MONITOR_NAME_KEYS
                  ];
                return (
                  <Checkbox
                    key={monitor.id}
                    checked={monitorIds.includes(monitor.id)}
                    onChange={() => toggleMonitor(monitor.id)}
                    label={nameKey ? tCommon(nameKey) : monitor.name}
                  />
                );
              })}
            </Stack>
          </StaffStatusField>
        )}
        <Stack direction="row" justifyContent="flex-end">
          <Button
            disabled={!canPost || postMutation.isPending}
            onClick={() => postMutation.mutate()}
          >
            {t("statusAdmin.incidents.post")}
          </Button>
        </Stack>
      </SettingsCard>
    );
  }
);
