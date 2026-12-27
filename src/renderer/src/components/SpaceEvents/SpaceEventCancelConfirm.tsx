import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEvent,
  type HttpException,
  SpaceEventStatus
} from "@mutualzz/types";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { useSetSpaceEventStatus } from "./useSpaceEvents";

interface Props {
  space: Space;
  event: APISpaceEvent;
}

export const SpaceEventCancelConfirm = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("space");
  const { mutate: setStatus, isPending } = useSetSpaceEventStatus(space.id);

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(420px, 90vw)"
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("events.cancelTitle")}
      </Typography>
      <Typography mb={2.5}>
        {event.recurrence
          ? t("events.cancelRepeatingBody", { name: event.name })
          : t("events.cancelBody", { name: event.name })}
      </Typography>
      <Stack spacing={1.25} direction="row">
        <Button
          color="neutral"
          expand
          size="lg"
          disabled={isPending}
          onClick={() => closeModal()}
        >
          {t("events.keep")}
        </Button>
        <Button
          color="danger"
          expand
          size="lg"
          loading={isPending}
          onClick={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Canceled },
              {
                onSuccess: () => closeModal(),
                onError: (error) =>
                  toast.error(
                    (error as HttpException).message || t("events.actionFailed")
                  )
              }
            )
          }
        >
          {t("events.cancel")}
        </Button>
      </Stack>
    </Paper>
  );
});
