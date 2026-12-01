import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCopyFeedback } from "./BridgeSettingsParts";

export const SetupServerModal = observer(
  ({ bridgeId }: { bridgeId: string }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const { copied, copyText } = useCopyFeedback<"command">();
    const [generatedCode, setGeneratedCode] = useState<string | null>(null);
    const [redeemCode, setRedeemCode] = useState("");
    const [pairedServerId, setPairedServerId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pairingsAtOpen] = useState(
      () => app.gateway.lastBridgePairing?.count ?? 0
    );
    const pairing = app.gateway.lastBridgePairing;

    useEffect(() => {
      if (
        pairing &&
        pairing.bridgeId === bridgeId &&
        pairing.count > pairingsAtOpen
      )
        closeModal();
    }, [pairing, bridgeId, pairingsAtOpen, closeModal]);

    const generateCodeMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.createBridgeSetupCode(bridgeId);
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.code;
      },
      onSuccess: (code) => {
        setError(null);
        setGeneratedCode(code);
      },
      onError: (err: Error) => setError(err.message)
    });

    const redeemMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.redeemBridgeSetupCode(
          bridgeId,
          redeemCode.trim()
        );
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.serverId;
      },
      onSuccess: (serverId) => {
        setError(null);
        setRedeemCode("");
        setPairedServerId(serverId);
      },
      onError: (err: Error) => setError(err.message)
    });

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={3}
        width="35vw"
      >
        <Stack direction="column" spacing={1}>
          <Typography level="h5" fontWeight="bold">
            {t("minecraftBridge.setupTitle")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.setupHint")}
          </Typography>
        </Stack>

        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}

        <Stack direction="column" spacing={1.25}>
          <Typography level="body-sm" fontWeight="bold">
            {t("minecraftBridge.linkPathApp")}
          </Typography>
          {generatedCode ? (
            <Stack direction="column" spacing={1}>
              <Typography level="body-sm">
                {t("minecraftBridge.setupRunCommand")}
              </Typography>
              <Typography fontFamily="monospace" level="h6">
                {t("minecraftBridge.setupCommand", { code: generatedCode })}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("minecraftBridge.setupServerIdHint", {
                  code: generatedCode
                })}
              </Typography>
              <Stack direction="row">
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() =>
                    void copyText(`/mzsetup ${generatedCode}`, "command")
                  }
                >
                  {copied === "command"
                    ? t("minecraftBridge.copied")
                    : t("minecraftBridge.copyCommand")}
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Stack direction="row">
              <Button
                size="sm"
                disabled={generateCodeMutation.isPending}
                onClick={() => generateCodeMutation.mutate()}
              >
                {generateCodeMutation.isPending
                  ? t("minecraftBridge.generating")
                  : t("minecraftBridge.generateCode")}
              </Button>
            </Stack>
          )}
        </Stack>

        <Divider textColor="muted" css={{ opacity: 0.4 }} />

        <Stack direction="column" spacing={1.25}>
          <Typography level="body-sm" fontWeight="bold">
            {t("minecraftBridge.setupPathGame")}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <InputWithLabel
              name="setupCode"
              label={t("minecraftBridge.setupCodeLabel")}
              value={redeemCode}
              onChange={(event) =>
                setRedeemCode(event.target.value.toUpperCase())
              }
              placeholder={t("minecraftBridge.redeemPlaceholder")}
              css={{ flex: 1 }}
            />
            <Button
              size="sm"
              disabled={redeemMutation.isPending || !redeemCode.trim()}
              onClick={() => redeemMutation.mutate()}
            >
              {redeemMutation.isPending
                ? t("minecraftBridge.setupRedeeming")
                : t("minecraftBridge.setupRedeem")}
            </Button>
          </Stack>
          {pairedServerId && (
            <Typography level="body-sm" color="success">
              {t("minecraftBridge.setupRedeemed", { serverId: pairedServerId })}
            </Typography>
          )}
        </Stack>

        <Button color="neutral" variant="soft" onClick={() => closeModal()}>
          {tCommon("close")}
        </Button>
      </Paper>
    );
  }
);
