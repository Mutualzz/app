import { useElementSize } from "@hooks/useElementSize";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import {
  CALL_TILE_GAP,
  fitCallFocus,
  STRIP_TILE_HEIGHT,
  STRIP_TILE_WIDTH,
  TILE_ASPECT
} from "./callGrid.utils";
import type { CallStageActions } from "./callStageActions";
import { CallTile } from "./CallTile";
import type { CallTileData } from "./callTiles";

interface Props {
  channel: Channel;
  tiles: CallTileData[];
  focusedTile: CallTileData;
  actions: CallStageActions;
}

export const CallFocus = observer(
  ({ channel, tiles, focusedTile, actions }: Props) => {
    const { ref, size } = useElementSize();
    const [screenAspect, setScreenAspect] = useState(TILE_ASPECT);

    const others = tiles.filter((tile) => tile.key !== focusedTile.key);
    const showStrip = actions.stripVisible && others.length > 0;
    const aspect = focusedTile.kind === "screen" ? screenAspect : TILE_ASPECT;
    const layout = size
      ? fitCallFocus(aspect, size.width, size.height, showStrip)
      : null;
    const stripOnSide = layout?.strip === "side";

    return (
      <div
        ref={ref}
        css={{
          display: "flex",
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          gap: CALL_TILE_GAP
        }}
        style={{ flexDirection: stripOnSide ? "row" : "column" }}
      >
        {layout && (
          <CallTile
            key={focusedTile.key}
            channel={channel}
            tile={focusedTile}
            width={layout.tileWidth}
            height={layout.tileHeight}
            actions={actions}
            onScreenAspect={setScreenAspect}
          />
        )}
        {layout && showStrip && (
          <div
            css={{
              display: "flex",
              flexShrink: 0,
              gap: CALL_TILE_GAP,
              justifyContent: "safe center"
            }}
            style={
              stripOnSide
                ? {
                    flexDirection: "column",
                    width: STRIP_TILE_WIDTH,
                    maxHeight: "100%",
                    overflowY: "auto"
                  }
                : {
                    flexDirection: "row",
                    height: STRIP_TILE_HEIGHT,
                    maxWidth: "100%",
                    overflowX: "auto"
                  }
            }
          >
            {others.map((tile) => (
              <CallTile
                key={tile.key}
                channel={channel}
                tile={tile}
                width={STRIP_TILE_WIDTH}
                height={STRIP_TILE_HEIGHT}
                actions={actions}
                compact
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);
