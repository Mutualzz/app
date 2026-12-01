import { useElementSize } from "@hooks/useElementSize";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { CALL_TILE_GAP, fitCallGrid } from "./callGrid.utils";
import type { CallStageActions } from "./callStageActions";
import { CallTile } from "./CallTile";
import type { CallTileData } from "./callTiles";

interface Props {
  channel: Channel;
  tiles: CallTileData[];
  actions?: CallStageActions;
}

export const CallGrid = observer(({ channel, tiles, actions }: Props) => {
  const { ref, size } = useElementSize();
  const layout = size
    ? fitCallGrid(tiles.length, size.width, size.height)
    : null;

  return (
    <div
      ref={ref}
      css={{
        display: "flex",
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        overflowX: "hidden",
        overflowY: "auto",
        justifyContent: "center",
        alignItems: "safe center"
      }}
    >
      {layout && (
        <div
          css={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            flexShrink: 0,
            gap: CALL_TILE_GAP
          }}
          style={{
            width:
              layout.columns * layout.tileWidth +
              (layout.columns - 1) * CALL_TILE_GAP
          }}
        >
          {tiles.map((tile) => (
            <CallTile
              key={tile.key}
              channel={channel}
              tile={tile}
              width={layout.tileWidth}
              height={layout.tileHeight}
              actions={actions}
            />
          ))}
        </div>
      )}
    </div>
  );
});
