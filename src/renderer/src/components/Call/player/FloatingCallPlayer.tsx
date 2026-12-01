import { CallTile } from "@components/Call/stage/CallTile";
import { TileButton } from "@components/Call/stage/CallTileControls";
import type { CallTileData } from "@components/Call/stage/callTiles";
import { Paper } from "@components/Paper";
import { useElementSize } from "@hooks/useElementSize";
import { useOpenChannel } from "@hooks/useOpenChannel";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@hooks/useStores";
import { useTheme } from "@mutualzz/ui-web";
import { ArrowsOutSimpleIcon, XIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  clampToArea,
  nearestCorner,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  positionInCorner
} from "./callPlayer.utils";
import { usePlayerDrag } from "./usePlayerDrag";

const AREA_EDGE = 16;
const AREA_TOP = 88;
const AREA_BOTTOM = 96;

interface PlayerProps {
  channel: Channel;
  tile: CallTileData;
  areaWidth: number;
  areaHeight: number;
}

const Player = observer(
  ({ channel, tile, areaWidth, areaHeight }: PlayerProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const openChannel = useOpenChannel();
    const reducedMotion = usePrefersReducedMotion();

    const area = { width: areaWidth, height: areaHeight };
    const returnToCall = () => openChannel(channel);

    const { position, dragging, handlers } = usePlayerDrag({
      position: positionInCorner(app.callPlayerCorner, area),
      clamp: (dragged) => clampToArea(dragged, area),
      onDrop: (dropped) =>
        app.setCallPlayerCorner(nearestCorner(dropped, area)),
      onPress: returnToCall
    });

    return (
      <div
        {...handlers}
        css={{
          position: "absolute",
          width: PLAYER_WIDTH,
          height: PLAYER_HEIGHT,
          borderRadius: 12,
          boxShadow: theme.shadows[3],
          pointerEvents: "auto",
          touchAction: "none",
          userSelect: "none",
          "&:hover [data-call-tile-controls]": { opacity: 1 }
        }}
        style={{
          left: position.left,
          top: position.top,
          cursor: dragging ? "grabbing" : "pointer",
          transition:
            dragging || reducedMotion
              ? undefined
              : "left 160ms ease, top 160ms ease"
        }}
      >
        <CallTile
          channel={channel}
          tile={tile}
          width={PLAYER_WIDTH}
          height={PLAYER_HEIGHT}
          compact
        />
        <Paper
          data-call-tile-controls=""
          variant="elevation"
          elevation={app.settings?.preferEmbossed ? 5 : 1}
          position="absolute"
          top="8px"
          right="8px"
          direction="row"
          alignItems="center"
          spacing={0.5}
          p={0.5}
          borderRadius={8}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          css={{
            zIndex: 2,
            cursor: "default",
            opacity: 0,
            transition: "opacity 160ms ease",
            "&:has(:focus-visible)": { opacity: 1 }
          }}
        >
          <TileButton
            label={t("voice.stage.returnToCall")}
            onClick={returnToCall}
          >
            <ArrowsOutSimpleIcon weight="bold" />
          </TileButton>
          <TileButton
            label={t("voice.stage.hidePlayer")}
            onClick={app.callStage.hidePlayer}
          >
            <XIcon weight="bold" />
          </TileButton>
        </Paper>
      </div>
    );
  }
);

export const FloatingCallPlayer = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { ref, size } = useElementSize();

  const { channel, playerTile } = app.callStage;
  if (!channel || !playerTile) return null;

  return createPortal(
    <div
      ref={ref}
      css={{
        position: "fixed",
        top: AREA_TOP,
        right: AREA_EDGE,
        bottom: AREA_BOTTOM,
        left: AREA_EDGE,
        zIndex: theme.zIndex.fab,
        pointerEvents: "none",
        WebkitAppRegion: "no-drag"
      }}
    >
      {size && (
        <Player
          key={playerTile.key}
          channel={channel}
          tile={playerTile}
          areaWidth={size.width}
          areaHeight={size.height}
        />
      )}
    </div>,
    document.body
  );
});
