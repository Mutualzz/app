import { Button } from "@components/Button";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const AppBlockedUsersSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const blocked = app.relationships.blocked;

  useEffect(() => {
    void app.relationships.resolveAll(true);
  }, [app.relationships]);

  useEffect(() => {
    for (const relationship of blocked) {
      const userId = relationship.otherUserIdForMe;
      if (userId) void app.users.resolve(userId);
    }
  }, [app.users, blocked]);

  return (
    <SettingsSection>
      {blocked.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("privacy.blockedUsersEmpty")}
        </Typography>
      ) : (
        blocked.map((relationship) => {
          const userId = relationship.otherUserIdForMe;
          const user = userId ? app.users.get(userId) : null;
          if (!userId) return null;

          return (
            <Stack
              key={relationship.id}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Stack direction="row" alignItems="center" spacing={1.25}>
                {user ? <UserAvatar user={user} size="sm" /> : null}
                <Typography level="body-sm">
                  {user?.displayName ?? userId}
                </Typography>
              </Stack>
              <Button
                variant="outlined"
                size="sm"
                color="neutral"
                onClick={() => void app.relationships.unblockUser(userId)}
              >
                {t("chat:contextMenu.unblock")}
              </Button>
            </Stack>
          );
        })
      )}
    </SettingsSection>
  );
});
