import {
  getStatusBadgeMask,
  isStatusBadgeVisible,
  StatusBadge
} from "@components/StatusBadge";
import { CDNRoutes, type PresenceStatus } from "@mutualzz/types";
import type { AvatarCosmeticOverrides } from "@components/Cosmetics/CosmeticDecoration";
import { themeColorVar } from "@mutualzz/ui-core";
import { Avatar, Paper, Stack, useTheme } from "@mutualzz/ui-web";
import { REST } from "@stores/REST.store";
import { UserAvatar } from "@components/User/UserAvatar";
import { UserDisplayName } from "@components/User/UserDisplayName";
import type { PreviewPerson } from "./usePreviewData";

interface MockAvatarProps {
  avatarType: number;
  size: number;
  status?: PresenceStatus;
  speaking?: boolean;
}

export const MockAvatar = ({
  avatarType,
  size,
  status,
  speaking
}: MockAvatarProps) => {
  const { theme } = useTheme();
  const version = theme.type === "light" ? "dark" : "light";
  const avatarUrl = REST.makeCDNUrl(
    CDNRoutes.defaultUserAvatar(avatarType, version)
  );
  const showBadge = !!status && isStatusBadgeVisible(status, false, false);

  return (
    <Stack
      position="relative"
      width={size}
      height={size}
      flexShrink={0}
      style={{
        borderRadius: "50%",
        outline: speaking ? `2px solid ${themeColorVar("success")}` : "none"
      }}
    >
      <Paper
        width={size}
        height={size}
        variant="elevation"
        elevation={5}
        borderRadius="50%"
        style={
          showBadge ? { maskImage: getStatusBadgeMask(size, false) } : undefined
        }
      >
        <Avatar size={size} src={avatarUrl} draggable={false} />
      </Paper>
      {showBadge && <StatusBadge status={status} size={size} cutout />}
    </Stack>
  );
};

interface PreviewAvatarProps {
  person: PreviewPerson;
  size: number;
  badge?: boolean;
  speaking?: boolean;
  cosmeticOverrides?: AvatarCosmeticOverrides;
}

export const PreviewAvatar = ({
  person,
  size,
  badge,
  speaking,
  cosmeticOverrides
}: PreviewAvatarProps) =>
  person.user ? (
    <UserAvatar
      user={person.user}
      member={person.member}
      size={size}
      badge={badge}
      speaking={speaking}
      cosmeticOverrides={cosmeticOverrides}
      disableContextMenu
    />
  ) : (
    <MockAvatar
      avatarType={person.mockAvatarType}
      size={size}
      status={badge ? person.status : undefined}
      speaking={speaking}
    />
  );

interface PreviewNameProps {
  person: PreviewPerson;
  fallbackColor?: string;
}

export const PreviewName = ({ person, fallbackColor }: PreviewNameProps) =>
  person.user ? (
    <UserDisplayName
      userId={person.user.id}
      nameStyle={person.nameStyle}
      fallbackColor={fallbackColor}
    >
      {person.name}
    </UserDisplayName>
  ) : (
    <>{person.name}</>
  );
