import { SettingsCard } from "@components/Settings/SettingsCard";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useCopyFeedback } from "./BridgeSettingsParts";
import { SetupServerModal } from "./SetupServerModal";
import {
  type BridgeDetail,
  type PluginConfig,
  pluginConfigTemplateYaml,
  pluginConfigYaml
} from "./types";

export const FreshConfigCard = ({
  bridgeId,
  config
}: {
  bridgeId: string;
  config: PluginConfig;
}) => {
  const { t } = useTranslation("settings");
  const { openModal } = useModal();
  const { copied, copyText } = useCopyFeedback<"config">();

  return (
    <SettingsCard>
      <Typography fontSize={18} fontWeight="bold">
        {t("minecraftBridge.pluginStepsTitle")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.setupHint")}
      </Typography>
      <Stack direction="row">
        <Button
          onClick={() =>
            openModal(
              "bridge-setup-server",
              <SetupServerModal bridgeId={bridgeId} />
            )
          }
        >
          {t("minecraftBridge.setupServer")}
        </Button>
      </Stack>
      <Divider lineColor="muted" css={{ opacity: 0.25 }} />
      <Typography level="body-sm" fontWeight="bold">
        {t("minecraftBridge.setupByHand")}
      </Typography>
      <Typography level="body-sm" color="warning">
        {t("minecraftBridge.tokenOnce")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep1")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep2")}
      </Typography>
      <Typography
        level="body-sm"
        fontFamily="monospace"
        css={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}
      >
        {pluginConfigYaml(config)}
      </Typography>
      <Stack direction="row" spacing={1.25} flexWrap="wrap">
        <Button
          variant="soft"
          onClick={() => copyText(pluginConfigYaml(config), "config")}
        >
          {copied === "config"
            ? t("minecraftBridge.copied")
            : t("minecraftBridge.copyConfig")}
        </Button>
      </Stack>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep3")}
      </Typography>
    </SettingsCard>
  );
};

export const PluginSetupSection = observer(
  ({
    spaceId,
    detail,
    onConfig,
    onError
  }: {
    spaceId: string;
    detail: BridgeDetail;
    onConfig: (config: PluginConfig) => void;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openModal } = useModal();
    const { copied, copyText } = useCopyFeedback<"template">();

    const rotateMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{ token: string; pluginConfig: PluginConfig }>(
          `/spaces/${spaceId}/bridge/token`,
          { serverId: detail.servers[0]?.serverId }
        ),
      onSuccess: (result) => {
        onError(null);
        onConfig(result.pluginConfig);
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"]
        });
      },
      onError: (err: Error) => onError(err.message)
    });

    return (
      <SettingsCard
        title={t("minecraftBridge.pluginSetup")}
        description={t("minecraftBridge.configTemplateHint")}
      >
        <Typography level="body-xs" textColor="muted">
          {t("minecraftBridge.rotateWarning")}
        </Typography>
        <Stack direction="row" spacing={1.25} flexWrap="wrap">
          <Button
            size="sm"
            onClick={() =>
              openModal(
                "bridge-setup-server",
                <SetupServerModal bridgeId={detail.id} />
              )
            }
          >
            {t("minecraftBridge.setupServer")}
          </Button>
          <Button
            color="warning"
            size="sm"
            disabled={rotateMutation.isPending}
            onClick={() => rotateMutation.mutate()}
          >
            {rotateMutation.isPending
              ? t("minecraftBridge.rotating")
              : t("minecraftBridge.rotateToken")}
          </Button>
          <Button
            size="sm"
            variant="soft"
            onClick={() =>
              copyText(
                pluginConfigTemplateYaml(
                  detail.servers[0]?.serverId ?? "my-server"
                ),
                "template"
              )
            }
          >
            {copied === "template"
              ? t("minecraftBridge.copied")
              : t("minecraftBridge.copyConfigTemplate")}
          </Button>
        </Stack>
      </SettingsCard>
    );
  }
);
