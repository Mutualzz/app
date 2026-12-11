import { ContextItem } from "@components/ContextItem";
import { useAppStore } from "@hooks/useStores";
import { PushPinIcon } from "@phosphor-icons/react";
import { isOverlaySupported } from "@utils/overlay";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const OverlayPinContextItem = observer(
  ({ channelId }: { channelId: string }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");

    if (!isOverlaySupported) return null;

    const pinned = app.overlay.chatChannelId === channelId;

    return (
      <ContextItem
        onClick={() =>
          app.setOverlaySettings({ chatChannelId: pinned ? null : channelId })
        }
        endDecorator={<PushPinIcon weight="fill" />}
      >
        {pinned
          ? t("contextMenu.unpinFromOverlay")
          : t("contextMenu.pinToOverlay")}
      </ContextItem>
    );
  }
);
