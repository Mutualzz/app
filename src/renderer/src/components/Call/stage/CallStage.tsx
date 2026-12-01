import { useFullscreen } from "@hooks/useFullscreen";
import { usePointerActivity } from "@hooks/usePointerActivity";
import { useAppStore } from "@hooks/useStores";
import { Stack, useTheme } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CallControls } from "./CallControls";
import { CallFocus } from "./CallFocus";
import { CallGrid } from "./CallGrid";
import type { CallStageActions } from "./callStageActions";
import { getCallTiles, isInCall } from "./callTiles";

interface Props {
  channel: Channel;
  outsideControls?: ReactNode;
}

export const CallStage = observer(({ channel, outsideControls }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { active, onPointerMove, onPointerLeave } = usePointerActivity();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [stripVisible, setStripVisible] = useState(true);

  const inCall = isInCall(app, channel);
  const tiles = getCallTiles(app, channel);
  const focusedTile = app.callStage.getFocusedTile(channel.id);
  const controls = inCall ? <CallControls /> : outsideControls;

  useEffect(() => {
    if (isFullscreen && !inCall) void toggleFullscreen();
  }, [isFullscreen, inCall, toggleFullscreen]);

  const actions: CallStageActions | undefined = inCall
    ? {
        focusedKey: focusedTile?.key ?? null,
        isFullscreen,
        stripVisible,
        canToggleStrip: tiles.length > 1,
        toggleStrip: () => setStripVisible((visible) => !visible),
        focus: (tile) => app.callStage.focus(channel.id, tile),
        clearFocus: app.callStage.clearFocus,
        toggleFullscreen: (tile) => {
          if (!isFullscreen) app.callStage.focus(channel.id, tile);
          void toggleFullscreen();
        }
      }
    : undefined;

  const stage = (
    <Stack
      position={isFullscreen ? "fixed" : "relative"}
      direction="column"
      flex={1}
      width="100%"
      minWidth={0}
      minHeight={0}
      p={2}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      css={{
        ...(active && {
          "& [data-call-tile]:hover [data-call-tile-controls]": { opacity: 1 }
        }),
        ...(isFullscreen && {
          inset: 0,
          zIndex: theme.zIndex.modal - 1,
          background: theme.colors.background,
          cursor: active ? undefined : "none",
          WebkitAppRegion: "no-drag"
        })
      }}
    >
      {focusedTile && actions ? (
        <CallFocus
          channel={channel}
          tiles={tiles}
          focusedTile={focusedTile}
          actions={actions}
        />
      ) : (
        <CallGrid channel={channel} tiles={tiles} actions={actions} />
      )}
      {controls && (
        <Stack
          position={isFullscreen ? "absolute" : "relative"}
          left={0}
          right={0}
          bottom={isFullscreen ? "16px" : 0}
          justifyContent="center"
          flexShrink={0}
          pt={isFullscreen ? 0 : 2}
          css={{ pointerEvents: "none", zIndex: 3 }}
        >
          <div
            css={{
              pointerEvents: "auto",
              transition: "opacity 160ms ease",
              "&:hover, &:has(:focus-visible)": { opacity: 1 },
              opacity: active || !isFullscreen ? 1 : 0
            }}
          >
            {controls}
          </div>
        </Stack>
      )}
    </Stack>
  );

  if (!isFullscreen) return stage;

  return (
    <>
      <Stack flex={1} minHeight={0} />
      {createPortal(stage, document.body)}
    </>
  );
});
