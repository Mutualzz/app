import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  spaceId: string;
  bridgeId: string;
  bridgeName: string;
  onDeleted?: () => void;
}

export const DeleteBridgeModal = observer(
  ({ spaceId, bridgeName, onDeleted }: Props) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const queryClient = useQueryClient();

    const { mutate: deleteBridge, isPending } = useMutation({
      mutationKey: ["delete-bridge", spaceId],
      mutationFn: () => app.rest.delete(`/spaces/${spaceId}/bridge`),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        onDeleted?.();
        closeModal();
      },
    });

    return (
      <Paper
          surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        justifyContent="space-between"
        spacing={5}
        width={460}
        maxWidth="90vw"
      >
        <Stack direction="column" spacing={5}>
          <Typography level="h5" fontWeight="bold">
            {t("minecraftBridge.deleteTitle", { name: bridgeName })}
          </Typography>
          <Stack direction="column" spacing={2}>
            <Typography level="body-sm" textColor="secondary">
              {t("minecraftBridge.deleteEverything")}
            </Typography>
            <Typography level="body-sm" textColor="secondary">
              {t("minecraftBridge.deleteArchiveHint")}
            </Typography>
          </Stack>
        </Stack>
        <Stack direction="row" spacing={1.25}>
          <Button
            color="neutral"
            variant="soft"
            expand
            disabled={isPending}
            onClick={() => closeModal()}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            color="danger"
            expand
            disabled={isPending}
            onClick={() => deleteBridge()}
          >
            {isPending
              ? t("minecraftBridge.deleting")
              : t("minecraftBridge.delete")}
          </Button>
        </Stack>
      </Paper>
    );
  },
);
