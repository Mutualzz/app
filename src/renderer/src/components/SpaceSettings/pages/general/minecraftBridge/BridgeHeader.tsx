import { SettingsCard } from "@components/Settings/SettingsCard";
import { InputWithLabel } from "@components/InputWithLabel";
import { DeleteBridgeModal } from "@components/Modals/DeleteBridgeModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@components/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccountLinkRow } from "./LinkAccount";
import type { BridgeDetail, MinecraftLink } from "./types";

export const BridgeHeader = observer(
  ({
    spaceId,
    bridge,
    link,
    canManage,
    onRemoved,
    onError
  }: {
    spaceId: string;
    bridge: BridgeDetail;
    link?: MinecraftLink | null;
    canManage: boolean;
    onRemoved: (bridgeId: string) => void;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { openModal } = useModal();
    const queryClient = useQueryClient();
    const [renaming, setRenaming] = useState(false);
    const [nameDraft, setNameDraft] = useState(bridge.name);

    const onUpdated = () => {
      onError(null);
      void queryClient.invalidateQueries({
        queryKey: ["space", spaceId, "bridge"]
      });
      void queryClient.invalidateQueries({ queryKey: ["me", "bridges"] });
    };

    const renameMutation = useMutation({
      mutationFn: (name: string) =>
        app.rest.patch(`/spaces/${spaceId}/bridge`, { name }),
      onSuccess: () => {
        onUpdated();
        setRenaming(false);
      },
      onError: (err: Error) => onError(err.message)
    });

    const archiveMutation = useMutation({
      mutationFn: (status: 0 | 1) =>
        app.rest.patch(`/spaces/${spaceId}/bridge`, { status }),
      onSuccess: onUpdated,
      onError: (err: Error) => onError(err.message)
    });

    const statusLabel = !bridge.hubConnected
      ? t("minecraftBridge.hubDisconnected")
      : bridge.onlineCount
        ? t("minecraftBridge.onlineCount", { count: bridge.onlineCount })
        : t("minecraftBridge.onlineNone");

    const trimmedDraft = nameDraft.trim();

    const startRenaming = () => {
      setNameDraft(bridge.name);
      setRenaming(true);
    };

    const openDelete = () =>
      openModal(
        "delete-bridge",
        <DeleteBridgeModal
          spaceId={spaceId}
          bridgeId={bridge.id}
          bridgeName={bridge.name}
          onDeleted={() => onRemoved(bridge.id)}
        />
      );

    return (
      <SettingsCard spacing={2}>
        {canManage && renaming ? (
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <InputWithLabel
              name="bridge-rename"
              label={t("minecraftBridge.bridgeName")}
              description={t("minecraftBridge.bridgeNameHint")}
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              placeholder={t("minecraftBridge.renamePlaceholder")}
              css={{ flex: 1 }}
            />
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={renameMutation.isPending}
              onClick={() => setRenaming(false)}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              size="sm"
              disabled={
                renameMutation.isPending ||
                !trimmedDraft ||
                trimmedDraft === bridge.name
              }
              onClick={() => renameMutation.mutate(trimmedDraft)}
            >
              {t("minecraftBridge.rename")}
            </Button>
          </Stack>
        ) : (
          <Stack direction="row" spacing={2} alignItems="center">
            <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
              <Typography fontSize={18} fontWeight="bold">
                {bridge.name}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {statusLabel}
              </Typography>
            </Stack>
            {canManage && (
              <Stack direction="row" spacing={1} css={{ flexShrink: 0 }}>
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  onClick={startRenaming}
                >
                  {t("minecraftBridge.rename")}
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  color="warning"
                  disabled={archiveMutation.isPending}
                  onClick={() =>
                    archiveMutation.mutate(bridge.status === 1 ? 0 : 1)
                  }
                >
                  {bridge.status === 1
                    ? t("minecraftBridge.restore")
                    : t("minecraftBridge.archive")}
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  color="danger"
                  onClick={openDelete}
                >
                  {t("minecraftBridge.delete")}
                </Button>
              </Stack>
            )}
          </Stack>
        )}

        <Divider textColor="muted" css={{ opacity: 0.4 }} />

        <AccountLinkRow spaceId={spaceId} bridge={bridge} link={link} />
      </SettingsCard>
    );
  }
);
