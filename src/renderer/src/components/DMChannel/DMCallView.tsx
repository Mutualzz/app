import { CallJoinControls } from "@components/Call/stage/CallJoinControls";
import { CallStage } from "@components/Call/stage/CallStage";
import { getCallTiles, hasCallVideo } from "@components/Call/stage/callTiles";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Stack, useTheme } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { motion } from "motion/react";
import type { PointerEvent as ReactPointerEvent } from "react";

const RESERVED_CHAT_HEIGHT = 280;

const ResizeBar = motion.create("div");

interface Props {
  channel: Channel;
}

export const DMCallView = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();

  if (!app.calls.isActive(channel.id)) return null;

  const embossed = app.settings?.preferEmbossed;
  const hasVideo = hasCallVideo(app, getCallTiles(app, channel));
  const height = hasVideo ? app.dmCallVideoHeight : app.dmCallViewHeight;

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const startY = event.clientY;
    const startHeight =
      event.currentTarget.parentElement?.getBoundingClientRect().height ??
      height;

    event.currentTarget.setPointerCapture(event.pointerId);

    const onMove = (moveEvent: PointerEvent) => {
      const nextHeight = startHeight + (moveEvent.clientY - startY);
      if (hasVideo) app.setDmCallVideoHeight(nextHeight);
      else app.setDmCallViewHeight(nextHeight);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return (
    <Stack
      direction="column"
      width="100%"
      height={height}
      css={{
        flexShrink: 0,
        maxHeight: `max(200px, calc(100vh - ${RESERVED_CHAT_HEIGHT}px))`,
        background: dynamicElevation(theme.colors.surface, embossed ? 1 : 0),
        overflow: "hidden"
      }}
    >
      <CallStage
        key={channel.id}
        channel={channel}
        outsideControls={<CallJoinControls channel={channel} />}
      />
      <ResizeBar
        onPointerDown={startResize}
        style={{
          height: 4,
          cursor: "row-resize",
          flexShrink: 0,
          touchAction: "none",
          userSelect: "none",
          backgroundColor: embossed
            ? dynamicElevation(theme.colors.surface, 4)
            : "transparent"
        }}
        whileHover={{
          backgroundColor: dynamicElevation(
            theme.colors.surface,
            embossed ? 6 : 2
          )
        }}
      />
    </Stack>
  );
});
