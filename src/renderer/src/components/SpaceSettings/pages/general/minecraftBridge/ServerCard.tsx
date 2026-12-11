import { ChannelName } from "@components/Channel/ChannelName";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { InputWithLabel } from "@components/InputWithLabel";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { minecraftServerLabel } from "@mutualzz/client";
import { Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { DiscordBindingModal } from "./DiscordBindingModal";
import { RemoveServerModal } from "./RemoveServerModal";
import { ServerSettingsSection } from "./ServerSettingsSection";
import { type BridgeDetail, formatLastSeen } from "./types";
import { VoiceBindingModal } from "./VoiceBindingModal";

const ServerCardRow = ({
  label,
  children,
  actions
}: {
  label: string;
  children: ReactNode;
  actions?: ReactNode;
}) => (
  <Stack direction="row" spacing={2} alignItems="flex-start">
    <Typography
      level="body-sm"
      fontWeight="bold"
      css={{ width: 120, flexShrink: 0, paddingTop: 4 }}
    >
      {label}
    </Typography>
    <Stack direction="column" spacing={0.75} flex={1} minWidth={0}>
      {children}
    </Stack>
    {actions && (
      <Stack direction="row" spacing={1} css={{ flexShrink: 0 }}>
        {actions}
      </Stack>
    )}
  </Stack>
);

export const ServerCard = observer(
  ({
    spaceId,
    detail,
    serverId,
    onError
  }: {
    spaceId: string;
    detail: BridgeDetail;
    serverId: string;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { openModal } = useModal();
    const queryClient = useQueryClient();

    const server = detail.servers.find(
      (knownServer) => knownServer.serverId === serverId
    );
    const serverName = minecraftServerLabel(server ?? { serverId });
    const online = detail.connectedServers.includes(serverId);
    const lastSeen = formatLastSeen(server?.lastSeenAt);
    const discordBinding = detail.discordBindings.find(
      (binding) => binding.serverId === serverId
    );
    const voiceBindings = (detail.voiceBindings ?? []).filter(
      (binding) => binding.serverId === serverId
    );

    const [renaming, setRenaming] = useState(false);
    const [nameDraft, setNameDraft] = useState(serverName);

    const refreshBridge = () => {
      onError(null);
      void queryClient.invalidateQueries({
        queryKey: ["space", spaceId, "bridge"]
      });
    };

    const renameMutation = useMutation({
      mutationFn: (displayName: string) =>
        app.rest.patch(
          `/spaces/${spaceId}/bridge/servers/${encodeURIComponent(serverId)}`,
          { displayName }
        ),
      onSuccess: () => {
        refreshBridge();
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", detail.id]
        });
        setRenaming(false);
      },
      onError: (err: Error) => onError(err.message)
    });

    const unbindDiscordMutation = useMutation({
      mutationFn: (bindingId: string) =>
        app.rest.delete(`/spaces/${spaceId}/bridge/discord/${bindingId}`),
      onSuccess: refreshBridge,
      onError: (err: Error) => onError(err.message)
    });

    const unbindVoiceMutation = useMutation({
      mutationFn: (bindingId: string) =>
        app.rest.delete(`/spaces/${spaceId}/bridge/voice/${bindingId}`),
      onSuccess: refreshBridge,
      onError: (err: Error) => onError(err.message)
    });

    const openDiscordModal = () =>
      openModal(
        "bridge-discord-binding",
        <DiscordBindingModal
          spaceId={spaceId}
          serverId={serverId}
          serverName={serverName}
          binding={discordBinding}
        />
      );

    const openVoiceModal = (binding?: (typeof voiceBindings)[number]) =>
      openModal(
        "bridge-voice-binding",
        <VoiceBindingModal
          spaceId={spaceId}
          serverId={serverId}
          serverName={serverName}
          binding={binding}
        />
      );

    const openRemoveModal = () =>
      openModal(
        "bridge-remove-server",
        <RemoveServerModal
          bridgeId={detail.id}
          serverId={serverId}
          serverName={serverName}
          ownToken={server?.ownToken ?? false}
        />
      );

    const startRenaming = () => {
      setNameDraft(serverName);
      setRenaming(true);
    };

    const trimmedDraft = nameDraft.trim();

    return (
      <SettingsCard spacing={2.5}>
        {renaming ? (
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <InputWithLabel
              name={`server-display-${serverId}`}
              label={t("minecraftBridge.serverDisplayName")}
              description={t("minecraftBridge.serverDisplayNameHint")}
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              placeholder={t("minecraftBridge.serverDisplayNamePlaceholder")}
              maxLength={64}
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
                trimmedDraft === serverName
              }
              onClick={() => renameMutation.mutate(trimmedDraft)}
            >
              {renameMutation.isPending
                ? t("minecraftBridge.savingServerName")
                : t("minecraftBridge.saveServerName")}
            </Button>
          </Stack>
        ) : (
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
              <Typography level="body-md" fontWeight="bold">
                {serverName}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("minecraftBridge.serverIdLabel", { id: serverId })}
                {" · "}
                {online
                  ? t("minecraftBridge.serverOnline")
                  : lastSeen
                    ? t("minecraftBridge.lastSeen", { when: lastSeen })
                    : t("minecraftBridge.lastSeenNever")}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} css={{ flexShrink: 0 }}>
              {server && (
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  onClick={startRenaming}
                >
                  {t("minecraftBridge.rename")}
                </Button>
              )}
              <Button
                size="sm"
                variant="soft"
                color="danger"
                onClick={openRemoveModal}
              >
                {t("minecraftBridge.removeServer")}
              </Button>
            </Stack>
          </Stack>
        )}

        <ServerCardRow
          label={t("minecraftBridge.discordBindTitle")}
          actions={
            <>
              <Button size="sm" variant="soft" onClick={openDiscordModal}>
                {discordBinding
                  ? t("minecraftBridge.change")
                  : t("minecraftBridge.connect")}
              </Button>
              {discordBinding && (
                <Button
                  size="sm"
                  variant="soft"
                  color="danger"
                  disabled={unbindDiscordMutation.isPending}
                  onClick={() =>
                    unbindDiscordMutation.mutate(discordBinding.id)
                  }
                >
                  {t("minecraftBridge.unbind")}
                </Button>
              )}
            </>
          }
        >
          {discordBinding ? (
            <>
              <Typography level="body-sm">
                {discordBinding.channelName
                  ? `#${discordBinding.channelName}`
                  : discordBinding.channelId}
                {discordBinding.guildName && (
                  <Typography as="span" level="body-sm" textColor="muted">
                    {` · ${discordBinding.guildName}`}
                  </Typography>
                )}
              </Typography>
              {!discordBinding.hasWebhook && (
                <Typography level="body-xs" color="warning">
                  {t("minecraftBridge.discordWebhookPending")}
                </Typography>
              )}
            </>
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.notConnected")}
            </Typography>
          )}
        </ServerCardRow>

        <ServerCardRow
          label={t("minecraftBridge.voiceBindTitle")}
          actions={
            <Button size="sm" variant="soft" onClick={() => openVoiceModal()}>
              {voiceBindings.length > 0
                ? t("minecraftBridge.addVoiceRoom")
                : t("minecraftBridge.connect")}
            </Button>
          }
        >
          {voiceBindings.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.notConnected")}
            </Typography>
          ) : (
            voiceBindings.map((binding) => {
              const voiceSpace = app.spaces.get(binding.spaceId);
              const voiceChannel = app.channels.get(binding.channelId);
              return (
                <Stack
                  key={binding.id}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                >
                  <Typography level="body-sm" flex={1} minWidth={0}>
                    {binding.name !== "default" && `${binding.name} → `}#
                    {voiceChannel?.name ? (
                      <ChannelName
                        name={voiceChannel.name}
                        spaceId={voiceChannel.spaceId}
                      />
                    ) : (
                      binding.channelId
                    )}
                    <Typography as="span" level="body-sm" textColor="muted">
                      {` · ${voiceSpace?.name ?? binding.spaceId}`}
                    </Typography>
                  </Typography>
                  <Button
                    size="sm"
                    variant="plain"
                    onClick={() => openVoiceModal(binding)}
                  >
                    {t("minecraftBridge.change")}
                  </Button>
                  <Button
                    size="sm"
                    variant="plain"
                    color="danger"
                    disabled={unbindVoiceMutation.isPending}
                    onClick={() => unbindVoiceMutation.mutate(binding.id)}
                  >
                    {t("minecraftBridge.unbind")}
                  </Button>
                </Stack>
              );
            })
          )}
        </ServerCardRow>

        {server?.settings && (
          <ServerSettingsSection
            spaceId={spaceId}
            bridgeId={detail.id}
            serverId={serverId}
            settings={server.settings}
            online={online}
            onError={onError}
          />
        )}
      </SettingsCard>
    );
  }
);
