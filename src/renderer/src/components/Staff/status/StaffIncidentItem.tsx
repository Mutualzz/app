import { Button } from "@components/Button";
import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { IncidentCard } from "@components/Status/IncidentCard";
import {
  INCIDENT_STATUSES,
  type Incident,
  type IncidentStatus,
  refreshStatusQueries,
  type StatusMonitor
} from "@components/Status/statusApi";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Option, Select, Stack, Textarea } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface StaffIncidentItemProps {
  incident: Incident;
  monitors: StatusMonitor[];
}

export const StaffIncidentItem = observer(
  ({ incident, monitors }: StaffIncidentItemProps) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openModal } = useModal();
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const [status, setStatus] = useState<IncidentStatus>(incident.status);
    const [message, setMessage] = useState("");
    const isResolved = incident.resolvedAt !== null;

    const updateMutation = useMutation({
      mutationFn: () =>
        app.rest.post(`/staff/status/incidents/${incident.id}/updates`, {
          status,
          body: message.trim()
        }),
      onSuccess: () => {
        toast.success(t("statusAdmin.incidents.updated"));
        setMessage("");
        void refreshStatusQueries(queryClient);
      },
      onError: () => toast.error(t("statusAdmin.errors.generic"))
    });

    const deleteMutation = useMutation({
      mutationFn: () =>
        app.rest.delete(`/staff/status/incidents/${incident.id}`),
      onSuccess: () => {
        toast.success(t("statusAdmin.incidents.deleted"));
        void refreshStatusQueries(queryClient);
      },
      onError: () => toast.error(t("statusAdmin.errors.generic"))
    });

    const confirmDelete = () =>
      openModal(
        `delete-incident-${incident.id}`,
        <DeleteConfirm
          title={t("statusAdmin.incidents.deleteTitle")}
          description={t("statusAdmin.incidents.deleteConfirm", {
            title: incident.title
          })}
          onConfirm={() => deleteMutation.mutateAsync()}
        />
      );

    return (
      <IncidentCard
        incident={incident}
        monitors={monitors}
        trailing={
          <Button
            size="sm"
            variant="plain"
            color="danger"
            startDecorator={<TrashIcon />}
            onClick={confirmDelete}
          >
            {t("statusAdmin.incidents.delete")}
          </Button>
        }
        footer={
          !isResolved && (
            <Stack direction="column" gap={1.5}>
              <Textarea
                value={message}
                maxLength={2000}
                rows={2}
                onChange={(event) => setMessage(event.target.value)}
              />
              <Stack direction="row" gap={2} justifyContent="flex-end">
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as IncidentStatus)}
                >
                  {INCIDENT_STATUSES.map((option) => (
                    <Option key={option} value={option}>
                      {tCommon(`statusPage.incidentStatus.${option}`)}
                    </Option>
                  ))}
                </Select>
                <Button
                  disabled={!message.trim() || updateMutation.isPending}
                  onClick={() => updateMutation.mutate()}
                >
                  {t("statusAdmin.incidents.postUpdate")}
                </Button>
              </Stack>
            </Stack>
          )
        }
      />
    );
  }
);
