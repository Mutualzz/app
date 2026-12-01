import { InputWithLabel } from "@components/InputWithLabel";
import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { UnlinkMinecraftModal } from "@components/Modals/UnlinkMinecraftModal";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import { Button } from "@renderer/components/Button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { useCopyFeedback } from "./BridgeSettingsParts";
import type { BridgeDetail, MinecraftLink } from "./types";

const LinkAccountModal = observer(
  ({ spaceId, bridgeId }: { spaceId: string; bridgeId: string }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();
    const queryClient = useQueryClient();
    const { copied, copyText } = useCopyFeedback<"code">();
    const [generatedCode, setGeneratedCode] = useState<string | null>(null);
    const [redeemCode, setRedeemCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    const linkQuery = useQuery({
      queryKey: ["me", "bridges", "link"],
      queryFn: () => app.rest.get<MinecraftLink | null>("/@me/bridges/link")
    });

    useEffect(() => {
      if (linkQuery.data) closeModal();
    }, [linkQuery.data, closeModal]);

    const generateCodeMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{
          code?: string;
          alreadyLinked?: boolean;
          minecraftName?: string;
        }>("/@me/bridges/link/code", { bridgeId }),
      onSuccess: (result) => {
        setError(null);
        if (result.code) setGeneratedCode(result.code);
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", "link"]
        });
      },
      onError: (err: Error) => setError(err.message)
    });

    const redeemMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{
          ok: boolean;
          joinedCount?: number;
        }>("/@me/bridges/link/redeem", {
          code: redeemCode.trim()
        }),
      onSuccess: (data) => {
        setError(null);
        setRedeemCode("");
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", "link"]
        });
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"]
        });
        if ((data.joinedCount ?? 0) > 0) {
          toast.success(
            t("minecraftBridge.joinedBridges", { count: data.joinedCount })
          );
        }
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
            {t("minecraftBridge.linkTitle")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.linkHint")}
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
                {t("minecraftBridge.yourCode")}
              </Typography>
              <Typography fontFamily="monospace" level="h6">
                {t("minecraftBridge.codeCommand", { code: generatedCode })}
              </Typography>
              <Stack direction="row">
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() =>
                    void copyText(`/mzlink ${generatedCode}`, "code")
                  }
                >
                  {copied === "code"
                    ? t("minecraftBridge.copied")
                    : t("minecraftBridge.copyConfig")}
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
            {t("minecraftBridge.linkPathGame")}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <InputWithLabel
              name="redeemCode"
              label={t("minecraftBridge.redeemTitle")}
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
                ? t("minecraftBridge.redeeming")
                : t("minecraftBridge.redeem")}
            </Button>
          </Stack>
        </Stack>

        <Button color="neutral" variant="soft" onClick={() => closeModal()}>
          {tCommon("close")}
        </Button>
      </Paper>
    );
  }
);

export const AccountLinkRow = observer(
  ({
    spaceId,
    bridge,
    link
  }: {
    spaceId: string;
    bridge: BridgeDetail;
    link?: MinecraftLink | null;
  }) => {
    const { t } = useTranslation("settings");
    const { openModal } = useModal();

    return (
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Typography
          level="body-sm"
          fontWeight="bold"
          css={{ width: 180, flexShrink: 0 }}
        >
          {t("minecraftBridge.yourAccount")}
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          flex={1}
          minWidth={0}
        >
          {link ? (
            <>
              <MinecraftAvatar
                uuid={link.minecraftUuid}
                name={link.minecraftName}
                size={24}
              />
              <Typography level="body-sm">{link.minecraftName}</Typography>
            </>
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.notLinked")}
              {!bridge.hubConnected &&
                ` · ${t("minecraftBridge.hubDisconnected")}`}
            </Typography>
          )}
        </Stack>
        {link ? (
          <Button
            size="sm"
            variant="soft"
            color="danger"
            onClick={() =>
              openModal(
                "unlink-minecraft",
                <UnlinkMinecraftModal
                  minecraftName={link.minecraftName}
                  minecraftUuid={link.minecraftUuid}
                />
              )
            }
          >
            {t("minecraftBridge.unlink")}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="soft"
            disabled={!bridge.hubConnected}
            onClick={() =>
              openModal(
                "link-minecraft",
                <LinkAccountModal spaceId={spaceId} bridgeId={bridge.id} />
              )
            }
          >
            {t("minecraftBridge.linkAccount")}
          </Button>
        )}
      </Stack>
    );
  }
);
