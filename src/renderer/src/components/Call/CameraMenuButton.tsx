import { ContextItem } from "@components/ContextItem";
import { ContextMenu } from "@components/ContextMenu";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { Portal } from "@mutualzz/ui-web";
import { CaretUpIcon, CheckIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";

const cameraMenuId = (placement: string) => `camera-menu-${placement}`;

interface Props {
  placement: "call" | "userBar";
  variant?: "plain" | "soft";
}

export const CameraMenuButton = observer(
  ({ placement, variant = "plain" }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { t: tSettings } = useTranslation("settings");
    const { openContextMenu } = useMenu();
    const { voice } = app;

    if (voice.cameras.length < 2) return null;

    const label = t("voice.controls.cameraOptions");
    const elevation = app.settings?.preferEmbossed ? 5 : 1;
    const selectedDeviceId =
      voice.currentCameraDeviceId ??
      voice.cameras.find((camera) => camera.deviceId === "default")?.deviceId ??
      voice.cameras[0]?.deviceId;

    const openMenu = (event: MouseEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      openContextMenu(
        event,
        { type: "custom", id: cameraMenuId(placement) },
        null,
        { x: Math.round(rect.left), y: Math.round(rect.top - 8) }
      );
    };

    return (
      <>
        <Tooltip content={label} placement="top">
          <IconButton
            size="sm"
            variant={variant}
            aria-label={label}
            onClick={openMenu}
          >
            <CaretUpIcon weight="bold" />
          </IconButton>
        </Tooltip>
        <Portal>
          <ContextMenu id={cameraMenuId(placement)} elevation={elevation}>
            {voice.cameras.map((camera) => (
              <ContextItem
                key={camera.deviceId}
                onClick={() => voice.setCameraDeviceId(camera.deviceId)}
                endDecorator={
                  camera.deviceId === selectedDeviceId ? (
                    <CheckIcon weight="bold" />
                  ) : undefined
                }
              >
                {camera.label || tSettings("voice.unknownCamera")}
              </ContextItem>
            ))}
          </ContextMenu>
        </Portal>
      </>
    );
  }
);
