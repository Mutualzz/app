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

interface Props {
  space: APIStaffSpace;
  onUpdated: (space: APIStaffSpace) => void;
}

export const StaffSpaceVanityModal = observer(({ space, onUpdated }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const [code, setCode] = useState(space.vanityCode ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const normalizedCode = code.trim().toLowerCase();
  const changed = normalizedCode !== (space.vanityCode ?? "");
  const removing = changed && normalizedCode === "";

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["staff-set-space-vanity", space.id],
    mutationFn: async () => {
      const ack = await app.gateway.setStaffSpaceVanity(
        space.id,
        normalizedCode || null,
        reason.trim()
      );
      if (!ack.ok) throw new Error(ack.message);
      return ack.space;
    },
    onSuccess: (updated) => {
      toast.success(tSpace("vanity.updated"));
      closeModal();
      onUpdated(updated);
    },
    onError: (exception) =>
      setError(exception.message || t("spaces.updateError"))
  });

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
        {t("space.actions.changeVanity")}
      </Typography>
      <Typography>
        {t("space.modals.vanityBody", { name: space.name })}
      </Typography>
      <Stack direction="column" spacing={1.25}>
        <Typography fontWeight="bold">{tSpace("vanity.title")}</Typography>
        <Input
          type="text"
          fullWidth
          value={code}
          maxLength={32}
          aria-label={tSpace("vanity.title")}
          startDecorator={
            <Typography level="body-sm" textColor="muted" whiteSpace="nowrap">
              /invite/
            </Typography>
          }
          onChange={(event) => {
            setError(null);
            setCode(event.target.value);
          }}
        />
        {error && (
          <Typography variant="plain" color="danger" level="body-sm">
            {error}
          </Typography>
        )}
      </Stack>
      <Stack direction="column" spacing={1.25}>
        <Typography fontWeight="bold">
          {t("user.modals.reasonRequired")}
        </Typography>
        <Textarea
          value={reason}
          maxLength={400}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("space.modals.reasonPlaceholder")}
          rows={3}
        />
      </Stack>
      <Stack spacing={1.25} direction="row">
        <Button color="neutral" expand size="lg" onClick={() => closeModal()}>
          {tCommon("cancel")}
        </Button>
        <Button
          color={removing ? "danger" : "primary"}
          expand
          size="lg"
          disabled={isPending || !changed || !reason.trim()}
          onClick={() => save()}
        >
          {removing ? tSpace("vanity.remove") : tSpace("vanity.save")}
        </Button>
      </Stack>
    </Paper>
  );
});
