import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type DiscordBinding,
  type DiscordStatus,
  isDiscordSnowflake
} from "./types";

export const DiscordBindingModal = observer(
  ({
    spaceId,
    serverId,
    serverName,
    binding
  }: {
    spaceId: string;
    serverId: string;
    serverName: string;
    binding?: DiscordBinding;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const queryClient = useQueryClient();
    const [guildId, setGuildId] = useState(binding?.guildId ?? "");
    const [channelId, setChannelId] = useState(binding?.channelId ?? "");
    const [error, setError] = useState<string | null>(null);

    const discordStatusQuery = useQuery({
      queryKey: ["me", "bridges", "discord", "status"],
      queryFn: () => app.rest.get<DiscordStatus>("/@me/bridges/discord/status")
    });

    const botInviteUrl = discordStatusQuery.data?.botInviteUrl;

    const openBotInvite = async () => {
      if (!botInviteUrl) return;
      if (isElectron) await window.api.shell.openExternal(botInviteUrl);
      else window.open(botInviteUrl, "_blank", "noopener,noreferrer");
    };

    const bindMutation = useMutation({
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/discord`, {
          serverId,
          guildId: guildId.trim(),
          channelId: channelId.trim()
        }),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"]
        });
        closeModal();
      },
      onError: (err: Error) => setError(err.message)
    });

    const save = () => {
      if (!isDiscordSnowflake(guildId) || !isDiscordSnowflake(channelId)) {
        setError(t("minecraftBridge.discordInvalidId"));
        return;
      }
      setError(null);
      bindMutation.mutate();
    };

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
            {t("minecraftBridge.discordModalTitle", { server: serverName })}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.discordBindHint")}
          </Typography>
        </Stack>

        <Stack direction="column" spacing={0.5}>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep1")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep2")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep3")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep4")}
          </Typography>
          {botInviteUrl && (
            <Stack direction="row" pt={1}>
              <Button
                size="sm"
                variant="soft"
                onClick={() => void openBotInvite()}
              >
                {t("minecraftBridge.discordInviteBot")}
              </Button>
            </Stack>
          )}
        </Stack>

        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}

        <InputWithLabel
          name="guildId"
          label={t("minecraftBridge.guildId")}
          value={guildId}
          onChange={(event) =>
            setGuildId(event.target.value.replace(/\s/g, ""))
          }
          placeholder={t("minecraftBridge.guildIdPlaceholder")}
        />
        <InputWithLabel
          name="channelId"
          label={t("minecraftBridge.channelId")}
          value={channelId}
          onChange={(event) =>
            setChannelId(event.target.value.replace(/\s/g, ""))
          }
          placeholder={t("minecraftBridge.channelIdPlaceholder")}
          description={t("minecraftBridge.discordBotPermissions")}
        />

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
              bindMutation.isPending || !guildId.trim() || !channelId.trim()
            }
            onClick={save}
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
