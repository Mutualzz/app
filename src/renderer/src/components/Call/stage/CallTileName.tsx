import { VoiceMinecraftBadge } from "@components/Channel/VoiceChannelMemberRow";
import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import {
  nameClipCss,
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import { IconSlot, Typography, useTheme } from "@mutualzz/ui-web";
import { MicrophoneSlashIcon } from "@phosphor-icons/react";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { interpolateNodes, nameToken } from "@utils/interpolateNodes";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import type { CallTileKind } from "./callTiles";

const STATUS_ICON_SIZE = 14;

interface Props {
  userId: string;
  kind: CallTileKind;
  name: string;
  user?: User;
  member?: SpaceMember;
}

export const CallTileName = observer(
  ({ userId, kind, name, user, member }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");

    const isParticipant = kind === "participant";
    const isSelf = app.account?.id === userId;
    const state = isParticipant ? app.voiceStates.get(userId) : undefined;

    const spaceMuted = !!state?.spaceMute;
    const spaceDeafened = !!state?.spaceDeaf;
    const muted =
      isParticipant &&
      (isSelf ? app.voice.effectiveSelfMute : spaceMuted || !!state?.selfMute);
    const deafened =
      isParticipant &&
      (isSelf
        ? app.voice.effectiveSelfDeaf
        : spaceDeafened || !!state?.selfDeaf);

    const live =
      kind === "screen" ||
      (!!state?.selfStream && !app.voice.isUserScreenSharing(userId));

    const styledName = (
      <UserDisplayName
        userId={userId}
        nameStyle={resolveNameStyle(member, user)}
      >
        {name}
      </UserDisplayName>
    );

    return (
      <Paper
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        position="absolute"
        left="8px"
        top="8px"
        direction="row"
        alignItems="center"
        spacing={1}
        px={1.5}
        py={0.75}
        borderRadius={8}
        maxWidth="calc(100% - 16px)"
        zIndex={1}
      >
        {muted && (
          <Tooltip
            content={t(
              spaceMuted ? "voice.controls.spaceMuted" : "voice.controls.muted"
            )}
          >
            <IconSlot size={STATUS_ICON_SIZE}>
              <MicrophoneSlashIcon
                weight="fill"
                color={spaceMuted ? theme.colors.danger : undefined}
              />
            </IconSlot>
          </Tooltip>
        )}
        {deafened && (
          <Tooltip
            content={t(
              spaceDeafened
                ? "voice.controls.spaceDeafened"
                : "voice.controls.deafened"
            )}
          >
            <IconSlot size={STATUS_ICON_SIZE}>
              <HeadphonesOffIcon
                weight="fill"
                color={spaceDeafened ? theme.colors.danger : undefined}
              />
            </IconSlot>
          </Tooltip>
        )}
        {state?.client === "minecraft" && <VoiceMinecraftBadge />}
        <Typography
          level="label-sm"
          minWidth={0}
          overflow="hidden"
          textOverflow="ellipsis"
          css={nameClipCss}
          whiteSpace="nowrap"
        >
          {kind === "screen"
            ? interpolateNodes(t("voice.screenLabel", { name: nameToken(0) }), [
                styledName
              ])
            : styledName}
        </Typography>
        {live && (
          <Paper
            variant="solid"
            color="success"
            px={0.75}
            py={0.25}
            borderRadius={4}
            flexShrink={0}
          >
            <Typography level="label-xs" css={{ letterSpacing: "0.04em" }}>
              {t("voice.controls.live")}
            </Typography>
          </Paper>
        )}
        {(kind === "ringing" || kind === "caller") && (
          <Typography level="label-sm" textColor="muted" whiteSpace="nowrap">
            {kind === "ringing" ? t("call.calling") : t("call.incoming")}
          </Typography>
        )}
      </Paper>
    );
  }
);
