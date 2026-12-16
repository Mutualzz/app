import { CallRingingAvatar } from "@components/Call/CallRingingAvatar";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { CallCameraVideo } from "@components/Voice/CallCameraVideo";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import type { ColorLike } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { CallScreenShare } from "./CallScreenShare";
import { type CallStageActions, canFocusTile } from "./callStageActions";
import { CallTileControls } from "./CallTileControls";
import { CallTileName } from "./CallTileName";
import type { CallTileData } from "./callTiles";

const MIN_AVATAR_SIZE = 32;
const MAX_AVATAR_SIZE = 160;
const AVATAR_STEP = 16;
const AVATAR_HEIGHT_RATIO = 0.36;

const avatarSizeFor = (tileHeight: number) => {
  const steps = Math.round((tileHeight * AVATAR_HEIGHT_RATIO) / AVATAR_STEP);
  return Math.min(
    MAX_AVATAR_SIZE,
    Math.max(MIN_AVATAR_SIZE, steps * AVATAR_STEP)
  );
};

interface Props {
  channel: Channel;
  tile: CallTileData;
  width: number;
  height: number;
  actions?: CallStageActions;
  compact?: boolean;
  onScreenAspect?: (aspect: number) => void;
}

export const CallTile = observer(
  ({
    channel,
    tile,
    width,
    height,
    actions,
    compact,
    onScreenAspect
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { openContextMenu } = useMenu();

    const { userId, kind } = tile;
    const isSelf = app.account?.id === userId;
    const isParticipant = kind === "participant";
    const user = app.users.get(userId);
    const space = channel.space ?? undefined;
    const member = space?.members.get(userId);
    const name =
      member?.displayName ??
      user?.displayName ??
      (isSelf ? app.account?.displayName : undefined) ??
      t("deletedUser");

    const getCameraStream = () => {
      if (!isParticipant) return null;
      return isSelf
        ? app.voice.getLocalCameraStream()
        : app.voice.getCameraStreamForUser(userId);
    };
    const cameraStream = getCameraStream();

    const speaking =
      isParticipant &&
      ((app.voice.isUserSpeaking(userId) &&
        !(isSelf && app.voice.effectiveSelfMute)) ||
        app.voice.isUserPlayingSound(userId));
    const connecting =
      isParticipant && isSelf && app.voice.connectionStatus === "connecting";

    const avatarSize = avatarSizeFor(height);

    const focusActions = canFocusTile(tile) ? actions : undefined;
    const focused = focusActions?.focusedKey === tile.key;

    const onClick = () => {
      if (focused) focusActions?.clearFocus();
      else focusActions?.focus(tile);
    };

    const onContextMenu = (event: MouseEvent) => {
      if (user) openContextMenu(event, { type: "user", user, space, member });
    };

    return (
      <Paper
        data-call-tile=""
        variant="solid"
        color={(user?.accentColor || "neutral") as ColorLike}
        position="relative"
        width={width}
        height={height}
        borderRadius={12}
        overflow="hidden"
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
        onClick={onClick}
        onContextMenu={onContextMenu}
        css={{
          cursor: focusActions ? "pointer" : undefined,
          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,
            borderRadius: "inherit",
            pointerEvents: "none",
            boxShadow: speaking
              ? `inset 0 0 0 3px ${theme.colors.success}`
              : "none",
            transition: "box-shadow 120ms ease"
          }
        }}
      >
        {kind === "screen" && (
          <CallScreenShare
            userId={userId}
            name={name}
            iconSize={avatarSize / 2}
            onWatch={() => focusActions?.focus(tile)}
            onAspect={onScreenAspect}
          />
        )}
        {(kind === "ringing" || kind === "caller") && (
          <CallRingingAvatar
            user={user}
            size={avatarSize}
            dimmed={kind === "ringing"}
          />
        )}
        {cameraStream && (
          <CallCameraVideo
            userId={userId}
            stream={cameraStream}
            isSelf={isSelf}
            objectFit={focused ? "contain" : "cover"}
            style={{ backgroundColor: "#000" }}
          />
        )}
        {isParticipant && !cameraStream && (
          <UserAvatar
            user={user ?? (isSelf ? app.account : null)}
            member={member}
            size={avatarSize}
            disableContextMenu
            style={{ opacity: connecting ? 0.55 : 1 }}
          />
        )}
        {focusActions && !compact && (
          <CallTileControls tile={tile} actions={focusActions} />
        )}
        <CallTileName
          userId={userId}
          kind={kind}
          name={name}
          user={user}
          member={member}
        />
      </Paper>
    );
  }
);
