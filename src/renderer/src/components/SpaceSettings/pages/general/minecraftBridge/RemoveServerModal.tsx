import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const RemoveServerModal = observer(
  ({
    bridgeId,
    serverId,
    serverName,
    ownToken
  }: {
    bridgeId: string;
    serverId: string;
    serverName: string;
    ownToken: boolean;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const [error, setError] = useState<string | null>(null);

    const removeMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.removeBridgeServer(bridgeId, serverId);
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
      },
      onSuccess: () => closeModal(),
      onError: (err: Error) => setError(err.message)
    });

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={2}
        width="min(440px, 90vw)"
      >
        <Typography level="h5" fontWeight="bold">
          {t("minecraftBridge.removeServerTitle", { name: serverName })}
        </Typography>
        <Typography level="body-sm">
          {t("minecraftBridge.removeServerBody")}
        </Typography>
        {ownToken ? (
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.removeServerOwnToken")}
          </Typography>
        ) : (
          <Typography level="body-sm" color="warning">
            {t("minecraftBridge.removeServerSharedToken")}
          </Typography>
        )}
        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}
        <Stack direction="row" spacing={1.25}>
          <Button
            color="neutral"
            variant="soft"
            expand
            disabled={removeMutation.isPending}
            onClick={() => closeModal()}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            color="danger"
            expand
            disabled={removeMutation.isPending}
            onClick={() => removeMutation.mutate()}
          >
            {removeMutation.isPending
              ? t("minecraftBridge.removingServer")
              : t("minecraftBridge.removeServerConfirm")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
