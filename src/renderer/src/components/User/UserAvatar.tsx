import { CosmeticHoverProvider } from "@components/Cosmetics/CosmeticMotion";
import type { CSSObject } from "@emotion/react";
import {
  type ColorLike,
  createColor,
  resolveResponsiveMerge,
  resolveShapeValue,
  resolveSize,
  type Size
} from "@mutualzz/ui-core";
import {
  Avatar as MAvatar,
  type AvatarProps,
  useTheme,
  Stack
} from "@mutualzz/ui-web";
import {
  CDNRoutes,
  ImageFormat,
  type APIUser,
  type Sizes
} from "@mutualzz/types";
import type { AccountStore } from "@stores/Account.store";
import { REST } from "@stores/REST.store";
import type { User } from "@stores/objects/User";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useAppStore } from "@hooks/useStores";
import { Paper } from "@components/Paper";
import {
  getStatusBadgeMask,
  isStatusBadgeVisible,
  StatusBadge
} from "@components/StatusBadge";
import { type SpaceMember } from "@stores/objects/SpaceMember";
import { UserIcon } from "@phosphor-icons/react";
import { useMenu } from "@contexts/ContextMenu.context";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import {
  type AvatarCosmeticOverrides,
  CosmeticDecorationGlow,
  CosmeticDecorationRings
} from "@components/Cosmetics/CosmeticDecoration";

type UserLike = AccountStore | User | APIUser;

function isStoreUser(user: UserLike): user is AccountStore | User {
  return (
    "constructAvatarUrl" in user &&
    typeof user.constructAvatarUrl === "function"
  );
}

interface UserAvatarProps extends AvatarProps {
  user?: UserLike | null;
  member?: SpaceMember;
  avatarHashOverride?: string | null;
  badge?: boolean;
  showInvisible?: boolean;
  showOffline?: boolean;
  speaking?: boolean;
  typing?: boolean;
  disableContextMenu?: boolean;
  cosmeticOverrides?: AvatarCosmeticOverrides;
}

const baseSizeMap: Record<Size, number> = {
  sm: 28,
  md: 36,
  lg: 48
};

export const UserAvatar = observer(
  ({
    user,
    member,
    avatarHashOverride,
    css,
    badge,
    showInvisible,
    showOffline,
    speaking,
    typing,
    shape,
    style,
    disableContextMenu,
    cosmeticOverrides,
    ...props
  }: UserAvatarProps & { css?: CSSObject }) => {
    const app = useAppStore();
    const { openContextMenu } = useMenu();
    const { theme } = useTheme();
    const [focused, setFocused] = useState(false);

    const resolvedUser = user
      ? isStoreUser(user)
        ? user
        : app.users.add(user)
      : null;

    const { radius } = resolveResponsiveMerge(
      theme,
      {
        shape
      },
      ({ shape: sp = "circle" }) => ({
        radius: resolveShapeValue(sp)
      })
    );

    const version = (() => {
      if (!resolvedUser) return theme.type === "light" ? "dark" : "light";

      return resolvedUser.defaultAvatar.color
        ? createColor(resolvedUser.defaultAvatar.color as ColorLike).isLight()
          ? "dark"
          : "light"
        : theme.type === "light"
          ? "dark"
          : "light";
    })();

    const { size: sizeProp, ...restProps } = props;

    const { size } = resolveResponsiveMerge(
      theme,
      { size: sizeProp || "md" },
      ({ size: s }) => ({ size: resolveSize(theme, s, baseSizeMap) })
    );

    if (!resolvedUser) {
      return (
        <MAvatar
          elevation={5}
          shape={shape}
          variant="elevation"
          size={size}
          {...restProps}
          draggable={false}
        >
          <UserIcon weight="fill" />
        </MAvatar>
      );
    }

    const status = app.presence.get(resolvedUser.id)?.status ?? "offline";
    const memberAvatarUrl =
      avatarHashOverride !== undefined
        ? avatarHashOverride &&
          REST.makeCDNUrl(
            CDNRoutes.profileImage(
              resolvedUser.id,
              avatarHashOverride,
              ImageFormat.WebP,
              128,
              focused && avatarHashOverride.startsWith("a_")
            )
          )
        : member?.avatar
          ? member.constructAvatarUrl(focused, size as Sizes)
          : null;
    const hasAvatar = !!memberAvatarUrl || !!resolvedUser.avatar;
    const showBadge =
      !!badge && isStatusBadgeVisible(status, showInvisible, showOffline);
    const badgeMask = showBadge
      ? getStatusBadgeMask(size, !!typing)
      : undefined;

    const resolveDecorationSpec = () => {
      if (cosmeticOverrides && "decoration" in cosmeticOverrides)
        return cosmeticOverrides.decoration ?? null;

      const cosmeticId = resolveEquippedCosmeticId(
        "decoration",
        app.users.get(resolvedUser.id)?.equippedCosmetics,
        member?.equippedCosmetics
      );
      return cosmeticId ? (app.cosmetics.get(cosmeticId)?.spec ?? null) : null;
    };
    const decorationSpec = resolveDecorationSpec();

    return (
      <Stack
        position="relative"
        width={size}
        height={size}
        flexShrink={0}
        style={{
          borderRadius: radius,
          outline: speaking ? `2px solid ${theme.colors.success}` : "none",
          ...style
        }}
        onContextMenu={(event) => {
          if (disableContextMenu) return;
          openContextMenu(event, {
            type: "user",
            user: resolvedUser,
            member
          });
        }}
      >
        <CosmeticHoverProvider hovered={focused}>
          {decorationSpec && (
            <CosmeticDecorationGlow
              spec={decorationSpec}
              size={size}
              radius={radius}
            />
          )}
          <Paper
            width={size}
            height={size}
            variant={
              hasAvatar
                ? "plain"
                : resolvedUser.defaultAvatar.color
                  ? "solid"
                  : "elevation"
            }
            borderRadius={radius}
            elevation={hasAvatar ? 0 : 5}
            style={{
              borderRadius: radius,
              ...(badgeMask && { maskImage: badgeMask })
            }}
            draggable={false}
          >
            <MAvatar
              size={size}
              onMouseEnter={() => setFocused(true)}
              onMouseLeave={() => setFocused(false)}
              src={
                memberAvatarUrl ??
                (focused
                  ? resolvedUser.constructAvatarUrl(
                      !!resolvedUser.avatar?.startsWith("a_"),
                      version,
                      size
                    )
                  : resolvedUser.constructAvatarUrl(false, version, size))
              }
              shape={shape}
              {...restProps}
            />
          </Paper>
          {decorationSpec && (
            <CosmeticDecorationRings
              spec={decorationSpec}
              size={size}
              radius={radius}
              badge={showBadge ? { typing: !!typing } : null}
            />
          )}
          {showBadge && (
            <StatusBadge
              status={status}
              size={size}
              elevation={0}
              showInvisible={showInvisible}
              showOffline={showOffline}
              typing={typing}
              cutout
            />
          )}
        </CosmeticHoverProvider>
      </Stack>
    );
  }
);
