import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { ClipboardIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type RuntimeInfo = Awaited<ReturnType<typeof window.api.runtime.getInfo>>;
type LinuxInstall = NonNullable<RuntimeInfo["linuxInstall"]>;

interface Props {
  install: LinuxInstall;
  onInstalled: (info: RuntimeInfo) => void;
}

export const InstallLinuxLibraries = observer(
  ({ install, onInstalled }: Props) => {
    const app = useAppStore();
    const { closeModal } = useModal();
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const [pending, setPending] = useState(false);
    const [manual, setManual] = useState(install.kind === "manual");
    const [notice, setNotice] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const installPackages = async () => {
      setPending(true);
      setNotice(null);
      try {
        const result = await window.api.runtime.installLinuxLibraries();
        if (result.status === "installed" && result.info.canSwitch) {
          onInstalled(result.info);
          return;
        }
        if (result.status === "cancelled") {
          setNotice(t("desktop.linuxLibrariesCancelled"));
        } else {
          if (result.status === "failed") {
            setNotice(t("desktop.linuxLibrariesFailed"));
          }
          setManual(true);
        }
      } catch {
        setNotice(t("desktop.linuxLibrariesFailed"));
        setManual(true);
      }
      setPending(false);
    };

    const copyCommand = async () => {
      if (!install.command) return;
      await navigator.clipboard.writeText(install.command);
      setCopied(true);
    };

    return (
      <Paper
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        width="min(480px, 90vw)"
      >
        <Typography level="h5" fontWeight="bold" marginBottom={2}>
          {manual
            ? t("desktop.linuxLibrariesManualTitle")
            : t("desktop.linuxLibrariesTitle")}
        </Typography>
        {notice && (
          <Typography mb={1.25} textColor="muted">
            {notice}
          </Typography>
        )}
        <Typography mb={1.25}>
          {!manual
            ? t("desktop.linuxLibrariesBody")
            : install.command
              ? t("desktop.linuxLibrariesManualCommand")
              : t("desktop.linuxLibrariesManualList")}
        </Typography>
        {manual && install.command ? (
          <Stack direction="row" alignItems="center" mb={2.5} spacing={1}>
            <Typography
              fontFamily="monospace"
              level="body-sm"
              css={{ flex: 1, wordBreak: "break-all" }}
            >
              {install.command}
            </Typography>
            <Tooltip
              content={
                copied
                  ? t("desktop.linuxLibrariesCopied")
                  : tCommon("editable.copy")
              }
            >
              <IconButton
                variant="plain"
                size="sm"
                onClick={copyCommand}
                aria-label={tCommon("editable.copy")}
              >
                <ClipboardIcon weight="fill" />
              </IconButton>
            </Tooltip>
          </Stack>
        ) : (
          <Stack direction="column" mb={2.5}>
            {install.packages.map((name) => (
              <Typography key={name} fontFamily="monospace" level="body-sm">
                {name}
              </Typography>
            ))}
          </Stack>
        )}
        <Stack spacing={1.25} direction="row">
          <Button
            color="neutral"
            expand
            size="lg"
            onClick={() => closeModal()}
            disabled={pending}
          >
            {manual ? tCommon("close") : tCommon("cancel")}
          </Button>
          {!manual && (
            <Button
              color="primary"
              expand
              size="lg"
              loading={pending}
              onClick={installPackages}
            >
              {t("desktop.linuxLibrariesInstall")}
            </Button>
          )}
        </Stack>
      </Paper>
    );
  }
);
