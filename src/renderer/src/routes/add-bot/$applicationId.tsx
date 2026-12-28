import { Button } from "@components/Button";
import Loading from "@components/Loader/Loading";
import { Paper } from "@components/Paper";
import { InviteCardSkeleton } from "@components/Skeletons";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import {
  applicationBotFlags,
  BitField,
  type PermissionFlag,
  permissionFlags
} from "@mutualzz/bitfield";
import { formatRestError } from "@mutualzz/client";
import { spacePermissionGroups } from "@mutualzz/i18n";
import type { APIApplicationInstall } from "@mutualzz/types";
import { Checkbox, Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const Route = createFileRoute("/add-bot/$applicationId")({
  component: observer(AddBotPage)
});

const permissionLabelKeys = new Map(
  spacePermissionGroups.flatMap((group) =>
    group.items.map((item) => [item.flag, item.labelKey] as const)
  )
);

function AddBotPage() {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const navigate = useNavigate();
  const { applicationId } = Route.useParams();
  const [chosenSpaceId, setChosenSpaceId] = useState<string | null>(null);
  const [removedFlags, setRemovedFlags] = useState<PermissionFlag[]>([]);

  const {
    data: install,
    error,
    isLoading
  } = useQuery({
    queryKey: ["bot-install", applicationId],
    queryFn: () =>
      app.rest.get<APIApplicationInstall>(
        `/applications/${applicationId}/install`
      ),
    enabled: !!app.token,
    retry: false
  });

  const mustContinueLater = !app.token || app.needsOnboarding;

  useEffect(() => {
    if (app.isAppLoading) return;
    app.setAddingBot(mustContinueLater ? applicationId : null);
  }, [app, app.isAppLoading, applicationId, mustContinueLater]);

  const manageableSpaces = app.spaces.positioned.filter((space) =>
    space.members.me?.hasPermission("ManageSpace")
  );
  const space =
    manageableSpaces.length === 1
      ? manageableSpaces[0]
      : manageableSpaces.find(({ id }) => id === chosenSpaceId);
  const me = space?.members.me;

  const requestedFlags = BitField.fromString(
    permissionFlags,
    install?.defaultPermissions ?? "0"
  ).toArray();
  const canGrant = (flag: PermissionFlag) =>
    !me ||
    space?.ownerId === me.userId ||
    me.hasPermission("Administrator") ||
    me.hasPermission(flag);
  const grantedFlags = requestedFlags.filter(
    (flag) => !removedFlags.includes(flag) && canGrant(flag)
  );

  const { mutate: addBot, isPending: adding } = useMutation({
    mutationFn: async (spaceId: string) => {
      await app.rest.post(`/spaces/${spaceId}/bots`, {
        applicationId,
        permissions: BitField.fromBits(permissionFlags, 0n)
          .add(...grantedFlags)
          .toString()
      });
      return spaceId;
    },
    onSuccess: (spaceId) => {
      toast.success(
        t("addBot.added", { name: botName, space: space?.name ?? "" })
      );
      navigate({ to: "/spaces/$spaceId", params: { spaceId }, replace: true });
    },
    onError: (addError) =>
      toast.error(formatRestError(addError, t("addBot.failed")))
  });

  if (app.isAppLoading) return <Loading />;
  if (!app.token) return <Navigate to="/login" replace />;
  if (app.needsOnboarding) return <Navigate to="/onboarding" replace />;

  const botName =
    install?.bot.globalName ?? install?.application.name ?? applicationId;
  const readsMessages =
    !!install &&
    BitField.fromString(applicationBotFlags, install.flags).has(
      "MessageContent"
    );

  const toggleFlag = (flag: PermissionFlag) =>
    setRemovedFlags((previous) =>
      previous.includes(flag)
        ? previous.filter((removed) => removed !== flag)
        : [...previous, flag]
    );

  const leave = () => navigate({ to: "/app", replace: true });

  return (
    <Stack
      width="100%"
      height="100%"
      justifyContent="center"
      alignItems="center"
      p={4}
    >
      <Paper
        direction="column"
        width={450}
        maxWidth="100%"
        maxHeight="100%"
        p={5}
        spacing={4}
        borderRadius={10}
        elevation={3}
      >
        {isLoading && <InviteCardSkeleton label={tChat("loading")} />}

        {error && (
          <>
            <Typography textAlign="center">
              {formatRestError(error, t("addBot.failed"))}
            </Typography>
            <Button expand color="neutral" onClick={leave}>
              {tCommon("back")}
            </Button>
          </>
        )}

        {install && (
          <>
            <Stack direction="column" alignItems="center" spacing={2}>
              <UserAvatar user={install.bot} size={64} />
              <Typography level="h5" fontWeight="bold" textAlign="center">
                {t("addBot.title", { name: botName })}
              </Typography>
              <Typography
                level="body-sm"
                textColor="secondary"
                textAlign="center"
              >
                {readsMessages
                  ? t("addBot.readsMessages")
                  : t("addBot.readsMentions")}
              </Typography>
            </Stack>

            {manageableSpaces.length === 0 ? (
              <Typography textAlign="center" textColor="muted">
                {t("addBot.noSpaces")}
              </Typography>
            ) : (
              <Select
                placeholder={t("addBot.chooseSpace")}
                value={space?.id ?? ""}
                onValueChange={(value) => {
                  if (typeof value === "string") setChosenSpaceId(value);
                }}
              >
                {manageableSpaces.map((option) => (
                  <Option key={option.id} value={option.id}>
                    {option.name}
                  </Option>
                ))}
              </Select>
            )}

            {requestedFlags.length > 0 && (
              <Stack
                direction="column"
                spacing={2}
                minHeight={0}
                overflowY="auto"
              >
                <Typography level="body-sm" fontWeight="bold">
                  {t("addBot.permissions")}
                </Typography>
                {requestedFlags.map((flag) => {
                  const labelKey = permissionLabelKeys.get(flag);
                  const label = labelKey ? t(labelKey) : flag;
                  const isGrantable = canGrant(flag);

                  return (
                    <Stack key={flag} direction="column">
                      <Checkbox
                        label={label}
                        checked={grantedFlags.includes(flag)}
                        disabled={!isGrantable || adding}
                        onChange={() => toggleFlag(flag)}
                      />
                      {!isGrantable && (
                        <Typography level="body-xs" textColor="muted">
                          {t("addBot.missingPermission")}
                        </Typography>
                      )}
                    </Stack>
                  );
                })}
              </Stack>
            )}

            <Stack direction="row" spacing={2}>
              <Button expand color="neutral" disabled={adding} onClick={leave}>
                {tCommon("cancel")}
              </Button>
              <Button
                expand
                color="success"
                loading={adding}
                disabled={!space || adding}
                onClick={() => space && addBot(space.id)}
              >
                {t("addBot.add")}
              </Button>
            </Stack>
          </>
        )}
      </Paper>
    </Stack>
  );
}
