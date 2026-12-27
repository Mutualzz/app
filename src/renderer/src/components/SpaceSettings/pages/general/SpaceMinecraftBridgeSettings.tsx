import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettings } from "@components/Settings/Settings.context";
import {
  CreateBridgeModal,
  type CreatedBridgeResult
} from "@components/Modals/CreateBridgeModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { minecraftServerLabel } from "@mutualzz/client";
import { Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@components/Button";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BansSection } from "./minecraftBridge/BansSection";
import { BridgeHeader } from "./minecraftBridge/BridgeHeader";
import { ChecklistItem } from "./minecraftBridge/BridgeSettingsParts";
import { MembersSection } from "./minecraftBridge/MembersSection";
import {
  FreshConfigCard,
  PluginSetupSection
} from "./minecraftBridge/PluginSetupSection";
import { ServersSection } from "./minecraftBridge/ServersSection";
import {
  type BridgeDetail,
  type BridgeTab,
  type MinecraftLink,
  type PluginConfig
} from "./minecraftBridge/types";

interface Props {
  spaceId: string;
  tab: BridgeTab;
  freshConfig: PluginConfig | null;
  onFreshConfig: (config: PluginConfig | null) => void;
}

export const SpaceMinecraftBridgeSettings = observer(
  ({ spaceId, tab, freshConfig, onFreshConfig }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { openModal } = useModal();
    const { navigate } = useSettings();
    const me = app.spaces.get(spaceId)?.members.me;
    const canCreate = !!me?.hasPermission("ManageSpace");
    const canManage = !!me?.hasMinecraftPermission("ManageMinecraftBridge");
    const canBan = !!me?.hasMinecraftPermission("BanMinecraftPlayers");
    const spaceBridgePath = `/spaces/${spaceId}/bridge`;

    const [error, setError] = useState<string | null>(null);

    const linkQuery = useQuery({
      queryKey: ["me", "bridges", "link"],
      queryFn: () => app.rest.get<MinecraftLink | null>("/@me/bridges/link")
    });

    const link = linkQuery.data;

    const bridgeQuery = useQuery({
      queryKey: ["space", spaceId, "bridge"],
      queryFn: async () => {
        try {
          return await app.rest.get<BridgeDetail>(spaceBridgePath);
        } catch {
          return null;
        }
      },
      refetchInterval: link ? false : 15_000
    });

    const bridge = bridgeQuery.data ?? null;

    const hasPluginConfig = !!freshConfig || (bridge?.tokens.length ?? 0) > 0;
    const hasDiscord = (bridge?.discordBindings.length ?? 0) > 0;
    const hasVoice = (bridge?.voiceBindings?.length ?? 0) > 0;
    const setupIncomplete = !hasPluginConfig || !link;

    const serverLabel = (serverId: string) =>
      minecraftServerLabel(
        bridge?.servers.find((server) => server.serverId === serverId) ?? {
          serverId
        }
      );

    const goToServers = () => navigate("minecraft-bridge/servers");

    const handleBridgeCreated = (created: CreatedBridgeResult) => {
      setError(null);
      onFreshConfig(created.pluginConfig);
      goToServers();
    };

    const openCreateBridge = () => {
      openModal(
        "create-bridge",
        <CreateBridgeModal spaceId={spaceId} onCreated={handleBridgeCreated} />
      );
    };

    const resetAfterBridgeDelete = (bridgeId: string) => {
      setError(null);
      onFreshConfig(null);
      app.bridgeChat.clear(bridgeId);
    };

    return (
      <Stack direction="column" width="100%" spacing={3}>
        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}

        {!bridge ? (
          <SettingsCard>
            <Typography level="body-md">
              {t(
                canCreate
                  ? "minecraftBridge.getStartedHint"
                  : "minecraftBridge.noBridgesMember"
              )}
            </Typography>
            {canCreate && (
              <Stack direction="row">
                <Button onClick={openCreateBridge}>
                  {t("minecraftBridge.create")}
                </Button>
              </Stack>
            )}
          </SettingsCard>
        ) : (
          <>
            <BridgeHeader
              spaceId={spaceId}
              bridge={bridge}
              link={link}
              canManage={canManage}
              onRemoved={resetAfterBridgeDelete}
              onError={setError}
            />

            {canManage && setupIncomplete && (
              <SettingsCard
                title={t("minecraftBridge.checklist.title")}
                spacing={1.25}
              >
                <ChecklistItem
                  done={hasPluginConfig}
                  label={t("minecraftBridge.checklist.plugin")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={hasDiscord}
                  label={t("minecraftBridge.checklist.discord")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={hasVoice}
                  label={t("minecraftBridge.checklist.voice")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={!!link}
                  label={t("minecraftBridge.checklist.link")}
                />
              </SettingsCard>
            )}

            {canManage && freshConfig && (
              <FreshConfigCard bridgeId={bridge.id} config={freshConfig} />
            )}

            {tab === "servers" && canManage && (
              <Stack direction="column" spacing={3}>
                <ServersSection
                  spaceId={spaceId}
                  detail={bridge}
                  onError={setError}
                />
                <PluginSetupSection
                  spaceId={spaceId}
                  detail={bridge}
                  onConfig={onFreshConfig}
                  onError={setError}
                />
              </Stack>
            )}

            {tab === "players" && (
              <Stack direction="column" spacing={3}>
                <MembersSection
                  spaceId={spaceId}
                  bridgeId={bridge.id}
                  canBan={canBan}
                  enabled
                />
                {canBan && (
                  <BansSection
                    spaceId={spaceId}
                    enabled
                    serverLabel={serverLabel}
                    onError={setError}
                  />
                )}
              </Stack>
            )}
          </>
        )}
      </Stack>
    );
  }
);
