import { ChannelName } from "@components/Channel/ChannelName";
import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { sanitizeServerId, type VoiceBinding } from "./types";

export const VoiceBindingModal = observer(
  ({
    spaceId,
    serverId,
    serverName,
    binding
  }: {
    spaceId: string;
    serverId: string;
    serverName: string;
    binding?: VoiceBinding;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const queryClient = useQueryClient();
    const [roomName, setRoomName] = useState(binding?.name ?? "default");
    const [voiceSpaceId, setVoiceSpaceId] = useState(binding?.spaceId ?? "");
    const [voiceChannelId, setVoiceChannelId] = useState(
      binding?.channelId ?? ""
    );
    const [error, setError] = useState<string | null>(null);

    const bindMutation = useMutation({
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/voice`, {
          serverId,
          name: roomName.trim() || "default",
          spaceId: voiceSpaceId,
          channelId: voiceChannelId
        }),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"]
        });
        closeModal();
      },
      onError: (err: Error) => setError(err.message)
    });

    const spaces = app.spaces.positioned;
    const selectedSpace =
      spaces.find((space) => space.id === voiceSpaceId) ??
      (voiceSpaceId ? app.spaces.get(voiceSpaceId) : undefined) ??
      null;
    const voiceChannels = selectedSpace
      ? selectedSpace.channels
          .filter((channel) => channel.isVoiceChannel)
          .sort(
            (first, second) => (first.position ?? 0) - (second.position ?? 0)
          )
      : [];

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={4}
        width="35vw"
      >
        <Stack direction="column" spacing={1}>
          <Typography level="h5" fontWeight="bold">
            {t("minecraftBridge.voiceModalTitle", { server: serverName })}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.voiceBindHint")}
          </Typography>
        </Stack>

        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}

        {!binding && (
          <InputWithLabel
            name="voiceRoomName"
            label={t("minecraftBridge.voiceRoomName")}
            description={t("minecraftBridge.voiceRoomNameHint")}
            value={roomName}
            onChange={(event) =>
              setRoomName(sanitizeServerId(event.target.value))
            }
            placeholder="default"
          />
        )}

        <Stack direction="column" spacing={0.5} width="100%">
          <Typography fontWeight={500} level="body-md">
            {t("minecraftBridge.voiceSpace")}
          </Typography>
          {spaces.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voiceNoSpaces")}
            </Typography>
          ) : (
            <Select
              value={voiceSpaceId}
              placeholder={t("minecraftBridge.voiceSpacePlaceholder")}
              onValueChange={(value) => {
                if (typeof value !== "string") return;
                setVoiceSpaceId(value);
                setVoiceChannelId("");
              }}
            >
              {spaces.map((space) => (
                <Option key={space.id} value={space.id}>
                  {space.name}
                </Option>
              ))}
            </Select>
          )}
        </Stack>

        <Stack direction="column" spacing={0.5} width="100%">
          <Typography fontWeight={500} level="body-md">
            {t("minecraftBridge.voiceChannel")}
          </Typography>
          {!voiceSpaceId ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voicePickSpaceFirst")}
            </Typography>
          ) : voiceChannels.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voiceNoChannels")}
            </Typography>
          ) : (
            <Select
              value={voiceChannelId}
              placeholder={t("minecraftBridge.voiceChannelPlaceholder")}
              onValueChange={(value) => {
                if (typeof value !== "string") return;
                setVoiceChannelId(value);
              }}
            >
              {voiceChannels.map((channel) => (
                <Option key={channel.id} value={channel.id}>
                  {channel.name ? (
                    <ChannelName
                      name={channel.name}
                      spaceId={channel.spaceId}
                    />
                  ) : (
                    channel.id
                  )}
                </Option>
              ))}
            </Select>
          )}
        </Stack>

        <Stack direction="row" spacing={1.25}>
          <Button
            color="neutral"
            variant="soft"
            expand
            disabled={bindMutation.isPending}
            onClick={() => closeModal()}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            expand
            disabled={
              bindMutation.isPending || !voiceSpaceId || !voiceChannelId
            }
            onClick={() => bindMutation.mutate()}
          >
            {bindMutation.isPending
              ? t("minecraftBridge.saving")
              : binding
                ? t("minecraftBridge.updateBinding")
                : t("minecraftBridge.saveBinding")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
