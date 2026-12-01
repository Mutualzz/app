import { InputWithLabel } from "@components/InputWithLabel";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { bridgeBanCommand } from "@mutualzz/validators";
import { Button } from "@renderer/components/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BridgeDetail, BridgeServerSettings } from "./types";

type SettingsPatch = Partial<BridgeServerSettings>;

const commandError = (command: string) => {
  const result = bridgeBanCommand.safeParse(command);
  return result.success ? null : (result.error.issues[0]?.message ?? null);
};

export const ServerSettingsSection = observer(
  ({
    spaceId,
    bridgeId,
    serverId,
    settings,
    online,
    onError
  }: {
    spaceId: string;
    bridgeId: string;
    serverId: string;
    settings: BridgeServerSettings;
    online: boolean;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();

    const [banDraft, setBanDraft] = useState(settings.banCommand);
    const [unbanDraft, setUnbanDraft] = useState(settings.unbanCommand);

    useEffect(() => {
      setBanDraft(settings.banCommand);
      setUnbanDraft(settings.unbanCommand);
    }, [settings.banCommand, settings.unbanCommand]);

    const settingsMutation = useMutation({
      mutationFn: async (patch: SettingsPatch) => {
        const ack = await app.gateway.updateBridgeServerSettings(
          bridgeId,
          serverId,
          patch
        );
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.settings;
      },
      onSuccess: (nextSettings) => {
        onError(null);
        queryClient.setQueryData<BridgeDetail>(
          ["space", spaceId, "bridge"],
          (detail) =>
            detail && {
              ...detail,
              servers: detail.servers.map((server) =>
                server.serverId === serverId
                  ? { ...server, settings: nextSettings }
                  : server
              )
            }
        );
      },
      onError: (err: Error) => onError(err.message)
    });

    const pendingPatch = settingsMutation.isPending
      ? settingsMutation.variables
      : undefined;
    const shown: BridgeServerSettings = { ...settings, ...pendingPatch };

    const banError = commandError(banDraft);
    const unbanError = commandError(unbanDraft);
    const commandsChanged =
      banDraft.trim() !== settings.banCommand ||
      unbanDraft.trim() !== settings.unbanCommand;

    return (
      <Stack direction="column" spacing={2}>
        <Typography level="body-sm" fontWeight="bold">
          {t("minecraftBridge.serverSettingsTitle")}
        </Typography>
        {!online && (
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.serverSettingsOffline")}
          </Typography>
        )}
        <SettingsToggleRow
          title={t("minecraftBridge.inventorySyncTitle")}
          description={t("minecraftBridge.inventorySyncHint")}
          checked={shown.inventorySync}
          disabled={settingsMutation.isPending}
          onChange={(inventorySync) =>
            settingsMutation.mutate({ inventorySync })
          }
        />
        <Divider lineColor="muted" css={{ opacity: 0.25 }} />
        <SettingsToggleRow
          title={t("minecraftBridge.remoteModerationTitle")}
          description={t("minecraftBridge.remoteModerationHint")}
          checked={shown.remoteModeration}
          disabled={settingsMutation.isPending}
          onChange={(remoteModeration) =>
            settingsMutation.mutate({ remoteModeration })
          }
        />
        {shown.remoteModeration && (
          <Stack direction="column" spacing={1.5}>
            <InputWithLabel
              name={`ban-command-${serverId}`}
              label={t("minecraftBridge.banCommandLabel")}
              description={t("minecraftBridge.banCommandHint")}
              value={banDraft}
              onChange={(event) => setBanDraft(event.target.value)}
              maxLength={200}
              showRandom={false}
              apiError={banDraft !== settings.banCommand ? banError : null}
            />
            <InputWithLabel
              name={`unban-command-${serverId}`}
              label={t("minecraftBridge.unbanCommandLabel")}
              value={unbanDraft}
              onChange={(event) => setUnbanDraft(event.target.value)}
              maxLength={200}
              showRandom={false}
              apiError={
                unbanDraft !== settings.unbanCommand ? unbanError : null
              }
            />
            <Stack direction="row" justifyContent="flex-end">
              <Button
                size="sm"
                disabled={
                  settingsMutation.isPending ||
                  !commandsChanged ||
                  Boolean(banError) ||
                  Boolean(unbanError)
                }
                onClick={() =>
                  settingsMutation.mutate({
                    banCommand: banDraft.trim(),
                    unbanCommand: unbanDraft.trim()
                  })
                }
              >
                {settingsMutation.isPending
                  ? t("minecraftBridge.savingCommands")
                  : t("minecraftBridge.saveCommands")}
              </Button>
            </Stack>
          </Stack>
        )}
        <Divider lineColor="muted" css={{ opacity: 0.25 }} />
        <SettingsToggleRow
          title={t("minecraftBridge.remoteInventoryEditTitle")}
          description={t("minecraftBridge.remoteInventoryEditHint")}
          checked={shown.remoteInventoryEdit}
          disabled={settingsMutation.isPending}
          onChange={(remoteInventoryEdit) =>
            settingsMutation.mutate({ remoteInventoryEdit })
          }
        />
      </Stack>
    );
  }
);
