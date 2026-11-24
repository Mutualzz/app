import {
  DEFAULT_AVATAR_TYPES,
  type DefaultAvatarState
} from "@components/Avatar/useDefaultAvatar";
import { Paper } from "@components/Paper";
import { CDNRoutes } from "@mutualzz/types";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Avatar, Stack, useTheme } from "@mutualzz/ui-web";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface TileProps {
  defaults: DefaultAvatarState;
  type: number;
  size: number;
  selected?: boolean;
  onClick?: () => void;
}

export const AvatarDefaultTile = observer(
  ({ defaults, type, size, selected = false, onClick }: TileProps) => {
    const { t } = useTranslation("settings");
    const { theme } = useTheme();
    const selectedRing = `0 0 0 2px ${theme.type === "dark" ? theme.colors.common.white : theme.colors.common.black}`;

    return (
      <Paper
        display="inline-block"
        css={{
          filter: selected ? "blur(1px)" : "none",
          boxShadow: selected ? selectedRing : "none",
          cursor: onClick
            ? defaults.saving
              ? "not-allowed"
              : "pointer"
            : "default"
        }}
        variant="solid"
        color={
          defaults.customColor || dynamicElevation(theme.colors.surface, 10)
        }
        boxShadow={theme.shadows[5]}
        borderRadius="50%"
      >
        <Avatar
          src={REST.makeCDNUrl(
            CDNRoutes.defaultUserAvatar(type, defaults.version)
          )}
          onClick={onClick}
          variant="plain"
          alt={t("profile.avatar.presets.defaultAvatarAlt")}
          size={size}
        />
      </Paper>
    );
  }
);

interface Props {
  defaults: DefaultAvatarState;
}

export const AvatarDefaultGrid = observer(({ defaults }: Props) => (
  <Stack
    spacing={2.5}
    alignItems="center"
    flexWrap="wrap"
    justifyContent="center"
  >
    {DEFAULT_AVATAR_TYPES.map((type) => (
      <AvatarDefaultTile
        key={type}
        defaults={defaults}
        type={type}
        size={128}
        selected={defaults.selectedType === type}
        onClick={() => defaults.select(type)}
      />
    ))}
  </Stack>
));
