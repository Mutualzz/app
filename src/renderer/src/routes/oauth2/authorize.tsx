import { Button } from "@components/Button";
import Loading from "@components/Loader/Loading";
import { Paper } from "@components/Paper";
import { InviteCardSkeleton } from "@components/Skeletons";
import { UserAvatar } from "@components/User/UserAvatar";
import { useBotInstall } from "@hooks/useBotInstall";
import { useAppStore } from "@hooks/useStores";
import {
  applicationBotFlags,
  BitField,
  type PermissionFlag,
  permissionFlags
} from "@mutualzz/bitfield";
import { formatRestError } from "@mutualzz/client";
import { Checkbox, Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { pickBotInviteSearch, readBotInvite } from "@utils/botInvite";
import { permissionLabel } from "@utils/permissionLabels";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const Route = createFileRoute("/oauth2/authorize")({
  validateSearch: pickBotInviteSearch,
  component: observer(AuthorizeBotPage)
});

function AuthorizeBotPage() {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const invite = readBotInvite(search);
  const applicationId = invite?.applicationId;
  const [chosenSpaceId, setChosenSpaceId] = useState<string | null>(null);
  const [removedFlags, setRemovedFlags] = useState<PermissionFlag[]>([]);

  const { data: install, error, isLoading } = useBotInstall(applicationId);

  const mustContinueLater = !app.token || app.needsOnboarding;

  useEffect(() => {
    if (app.isAppLoading) return;
    app.setPendingBotInvite(mustContinueLater ? search : null);
  }, [app, app.isAppLoading, search, mustContinueLater]);

  const manageableSpaces = app.spaces.positioned.filter((space) =>
    space.members.me?.hasPermission("ManageSpace")
  );
  const selectableSpaces = invite?.isSpaceFixed
    ? manageableSpaces.filter(({ id }) => id === invite.spaceId)
    : manageableSpaces;
  const space =
    selectableSpaces.length === 1
      ? selectableSpaces[0]
      : selectableSpaces.find(
          ({ id }) => id === (chosenSpaceId ?? invite?.spaceId)
        );
  const me = space?.members.me;

  const requestedFlags = BitField.fromString(
    permissionFlags,
    invite?.permissions ?? install?.defaultPermissions ?? "0"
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

  const botName = install?.bot.globalName ?? install?.application.name ?? "";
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

        {(error || !invite) && (
          <>
            <Typography textAlign="center">
              {invite
                ? formatRestError(error, t("addBot.failed"))
                : t("addBot.invalidLink")}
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

            {selectableSpaces.length === 0 ? (
              <Typography textAlign="center" textColor="muted">
                {invite?.isSpaceFixed
                  ? t("addBot.fixedSpace")
                  : t("addBot.noSpaces")}
              </Typography>
            ) : (
              <Select
                placeholder={t("addBot.chooseSpace")}
                value={space?.id ?? ""}
                disabled={invite?.isSpaceFixed}
                onValueChange={(value) => {
                  if (typeof value === "string") setChosenSpaceId(value);
                }}
              >
                {selectableSpaces.map((option) => (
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
                  const isGrantable = canGrant(flag);

                  return (
                    <Stack key={flag} direction="column">
                      <Checkbox
                        label={permissionLabel(flag, t)}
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
