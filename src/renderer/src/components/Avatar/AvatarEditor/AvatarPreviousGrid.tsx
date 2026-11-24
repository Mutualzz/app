import type { PreviousAvatarState } from "@components/Avatar/usePreviousAvatar";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import { Avatar, Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  previous: PreviousAvatarState;
}

export const AvatarPreviousGrid = observer(({ previous }: Props) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const app = useAppStore();
  const [focusedAvatar, setFocusedAvatar] = useState<string | null>(null);
  const selectedRing = `0 0 0 2px ${theme.type === "dark" ? theme.colors.common.white : theme.colors.common.black}`;
  const previousAvatars = app.account?.previousAvatars ?? [];

  if (previousAvatars.length === 0)
    return (
      <Stack spacing={2.5} direction="column" alignItems="center">
        <Typography fontWeight="bold" level="h6">
          {t("profile.avatar.presets.noPreviousFound")}
        </Typography>
        <Typography level="body-sm">
          {t("profile.avatar.presets.previousAutoSaveHint")}
        </Typography>
      </Stack>
    );

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      spacing={2.5}
      justifyContent="center"
      alignItems="center"
    >
      {previousAvatars.map((avatar) => {
        const selected = previous.selectedAvatar === avatar;

        return (
          <Box
            key={avatar}
            position="relative"
            onMouseEnter={() => setFocusedAvatar(avatar)}
            onMouseLeave={() => setFocusedAvatar(null)}
            onFocus={() => setFocusedAvatar(avatar)}
          >
            {(focusedAvatar === avatar || selected) && (
              <IconButton
                onClick={() => previous.deleteAvatar(avatar)}
                disabled={previous.deleting}
                css={{ position: "absolute", top: 0, right: 0, zIndex: 1 }}
                color="danger"
                size="sm"
              >
                <TrashIcon weight="fill" />
              </IconButton>
            )}
            <Avatar
              src={app.account?.previousAvatarUrls.get(avatar)}
              onClick={() => previous.select(avatar)}
              alt={t("profile.avatar.presets.previousAvatarAlt")}
              size={128}
              css={{
                filter: selected ? "blur(1px)" : "none",
                cursor: previous.saving ? "not-allowed" : "pointer",
                boxShadow: selected ? selectedRing : "none"
              }}
            />
          </Box>
        );
      })}
    </Stack>
  );
});
