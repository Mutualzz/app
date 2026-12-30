import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { USER_APPS_QUERY_KEY, useUserApps } from "@hooks/useUserApps";
import { formatRestError } from "@mutualzz/client";
import type { APIUserApp, Snowflake } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const AppUserAppsSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { data: userApps, error, isLoading } = useUserApps();

  const {
    mutate: removeApp,
    isPending: removing,
    variables: removingId
  } = useMutation({
    mutationFn: (applicationId: Snowflake) =>
      app.rest.delete(`/@me/apps/${applicationId}`),
    onSuccess: (_removed, applicationId) =>
      queryClient.setQueryData<APIUserApp[]>(USER_APPS_QUERY_KEY, (previous) =>
        previous?.filter(({ application }) => application.id !== applicationId)
      ),
    onError: (removeError) =>
      toast.error(formatRestError(removeError, t("applications.error")))
  });

  if (isLoading)
    return (
      <ListSkeleton label={t("chat:loading")} count={2} leading="avatar" />
    );

  return (
    <SettingsSection description={t("apps.hint")}>
      {!userApps?.length ? (
        <Typography level="body-sm" textColor="muted">
          {error
            ? formatRestError(error, t("applications.error"))
            : t("apps.empty")}
        </Typography>
      ) : (
        userApps.map(({ application, bot }) => (
          <Stack
            key={application.id}
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
              minWidth={0}
            >
              <UserAvatar user={bot} size="sm" />
              <Typography
                level="body-sm"
                overflow="hidden"
                textOverflow="ellipsis"
                whiteSpace="nowrap"
              >
                {bot.globalName ?? application.name}
              </Typography>
            </Stack>
            <Button
              variant="outlined"
              size="sm"
              color="danger"
              disabled={removing}
              loading={removing && removingId === application.id}
              onClick={() => removeApp(application.id)}
              css={{ flexShrink: 0 }}
            >
              {t("common:remove")}
            </Button>
          </Stack>
        ))
      )}
    </SettingsSection>
  );
});
