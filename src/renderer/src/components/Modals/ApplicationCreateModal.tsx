import { Button } from "@components/Button";
import { APPLICATIONS_QUERY_KEY } from "@components/Developers/useApplications";
import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  onCreated: (application: APIApplication) => void;
}

export const ApplicationCreateModal = observer(({ onCreated }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const queryClient = useQueryClient();
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const [name, setName] = useState("");

  const { mutate: create, isPending: creating } = useMutation({
    mutationFn: () =>
      app.rest.post<APIApplication>("/applications", { name: name.trim() }),
    onSuccess: (created) => {
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) => [created, ...(previous ?? [])]
      );
      toast.success(t("applications.created"));
      closeModal();
      onCreated(created);
    },
    onError: (error) =>
      toast.error(formatRestError(error, t("applications.error")))
  });

  const canCreate = !creating && name.trim().length >= 2;

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(440px, 90vw)"
      spacing={3}
    >
      <Stack direction="column" spacing={0.5}>
        <Typography level="h5" fontWeight="bold">
          {t("applications.create")}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {t("applications.createDescription")}
        </Typography>
      </Stack>
      <InputWithLabel
        name="application-new-name"
        label={t("applications.name")}
        value={name}
        maxLength={32}
        autoFocus
        disabled={creating}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && canCreate) create();
        }}
      />
      <Stack spacing={1.25} direction="row">
        <Button
          color="neutral"
          expand
          size="lg"
          disabled={creating}
          onClick={() => closeModal()}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="success"
          expand
          size="lg"
          loading={creating}
          disabled={!canCreate}
          onClick={() => create()}
        >
          {tCommon("create")}
        </Button>
      </Stack>
    </Paper>
  );
});
