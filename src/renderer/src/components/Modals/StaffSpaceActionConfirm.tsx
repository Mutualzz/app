import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffSpace } from "@mutualzz/types";
import { Button, Input, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export type StaffSpaceActionMode = "lockdown" | "lift" | "delete";

interface Props {
  space: APIStaffSpace;
  mode: StaffSpaceActionMode;
  onUpdated: (space: APIStaffSpace) => void;
  onDeleted: () => void;
}

const modeKeys = {
  lockdown: {
    title: "report.actions.lockDownSpace",
    body: "space.modals.lockdownBody",
    success: "report.toasts.lockdownSuccess",
    color: "warning"
  },
  lift: {
    title: "space.actions.liftLockdown",
    body: "space.modals.liftBody",
    success: "space.toasts.lockdownLifted",
    color: "success"
  },
  delete: {
    title: "report.actions.shutDownSpace",
    body: "space.modals.deleteBody",
    success: "space.toasts.deleted",
    color: "danger"
  }
} as const;

export const StaffSpaceActionConfirm = observer(
  ({ space, mode, onUpdated, onDeleted }: Props) => {
    const app = useAppStore();
    const { closeModal } = useModal();
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const [reason, setReason] = useState("");
    const [confirmName, setConfirmName] = useState("");
    const keys = modeKeys[mode];

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-space-action", mode, space.id],
      mutationFn: async () => {
        if (mode === "delete") {
          const ack = await app.gateway.deleteStaffSpace(
            space.id,
            reason.trim()
          );
          if (!ack.ok) throw new Error(ack.message);
          return null;
        }

        const ack = await app.gateway.setStaffSpaceLockdown(
          space.id,
          mode === "lockdown",
          reason.trim()
        );
        if (!ack.ok) throw new Error(ack.message);
        return ack.space;
      },
      onSuccess: (updated) => {
        toast.success(t(keys.success));
        closeModal();
        if (updated) onUpdated(updated);
        else onDeleted();
      },
      onError: (error) => toast.error(error.message || t("spaces.updateError"))
    });

    const nameConfirmed =
      mode !== "delete" || confirmName.trim() === space.name.trim();

    return (
      <Paper
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={4.75}
        borderRadius={12}
        direction="column"
        width="25vw"
        minWidth={320}
        spacing={2.5}
      >
        <Typography level="h5" fontWeight="bold">
          {t(keys.title)}
        </Typography>
        <Typography>{t(keys.body, { name: space.name })}</Typography>
        <Stack direction="column" spacing={1.25}>
          <Typography fontWeight="bold">
            {t("user.modals.reasonRequired")}
          </Typography>
          <Textarea
            value={reason}
            maxLength={512}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("space.modals.reasonPlaceholder")}
            rows={3}
          />
        </Stack>
        {mode === "delete" && (
          <Stack direction="column" spacing={1.25}>
            <Typography fontWeight="bold">
              {t("space.modals.confirmName", { name: space.name })}
            </Typography>
            <Input
              type="text"
              fullWidth
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
            />
          </Stack>
        )}
        <Stack spacing={1.25} direction="row">
          <Button color="neutral" expand size="lg" onClick={() => closeModal()}>
            {tCommon("cancel")}
          </Button>
          <Button
            color={keys.color}
            expand
            size="lg"
            disabled={isPending || !reason.trim() || !nameConfirmed}
            onClick={() => submit()}
          >
            {t(keys.title)}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
