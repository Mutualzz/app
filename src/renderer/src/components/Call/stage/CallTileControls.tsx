import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import {
  ArrowsInSimpleIcon,
  ArrowsOutSimpleIcon,
  CornersInIcon,
  CornersOutIcon,
  EyeSlashIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CallStageActions } from "./callStageActions";
import type { CallTileData } from "./callTiles";
import { CallStreamVolume } from "./CallStreamVolume";

interface TileButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
}

export const TileButton = ({ label, onClick, children }: TileButtonProps) => (
  <Tooltip content={label}>
    <IconButton size="sm" aria-label={label} onClick={onClick}>
      {children}
    </IconButton>
  </Tooltip>
);

interface Props {
  tile: CallTileData;
  actions: CallStageActions;
}

export const CallTileControls = observer(({ tile, actions }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");

  const { userId, kind } = tile;
  const { focusedKey, isFullscreen, stripVisible } = actions;
  const focused = focusedKey === tile.key;
  const watching =
    kind === "screen" &&
    app.account?.id !== userId &&
    app.voice.isWatchingScreenShare(userId);
  const hasStreamAudio =
    watching && app.voice.availableScreenAudioShares.has(userId);

  const stopWatching = () => {
    if (focused) actions.clearFocus();
    app.voice.stopWatchingScreenShare(userId);
  };

  return (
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
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      css={{
        zIndex: 2,
        opacity: 0,
        transition: "opacity 160ms ease",
        "&:hover, &:has(:focus-visible)": { opacity: 1 }
      }}
    >
      {hasStreamAudio && <CallStreamVolume userId={userId} />}
      {watching && (
        <TileButton label={t("voice.stopWatching")} onClick={stopWatching}>
          <EyeSlashIcon weight="fill" />
        </TileButton>
      )}
      {focused && actions.canToggleStrip && (
        <TileButton
          label={
            stripVisible
              ? t("voice.stage.hideOthers")
              : t("voice.stage.showOthers")
          }
          onClick={actions.toggleStrip}
        >
          <UsersIcon weight={stripVisible ? "fill" : "regular"} />
        </TileButton>
      )}
      <TileButton
        label={focused ? t("voice.stage.backToGrid") : t("voice.stage.enlarge")}
        onClick={() => (focused ? actions.clearFocus() : actions.focus(tile))}
      >
        {focused ? (
          <ArrowsInSimpleIcon weight="bold" />
        ) : (
          <ArrowsOutSimpleIcon weight="bold" />
        )}
      </TileButton>
      <TileButton
        label={
          isFullscreen
            ? t("voice.stage.exitFullScreen")
            : t("voice.stage.fullScreen")
        }
        onClick={() => actions.toggleFullscreen(tile)}
      >
        {isFullscreen ? (
          <CornersInIcon weight="bold" />
        ) : (
          <CornersOutIcon weight="bold" />
        )}
      </TileButton>
    </Paper>
  );
});
