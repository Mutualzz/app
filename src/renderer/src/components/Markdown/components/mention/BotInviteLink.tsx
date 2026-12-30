import { UserAvatar } from "@components/User/UserAvatar";
import { useBotInstall } from "@hooks/useBotInstall";
import { BitField, permissionFlags } from "@mutualzz/bitfield";
import { ApplicationIntegrationType } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { CaretRightIcon, RobotIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { BotInvite, BotInviteSearch } from "@utils/botInvite";
import { permissionLabel } from "@utils/permissionLabels";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

const MAX_SINGLE_COLUMN = 10;

interface Props extends LinkPillSlateProps {
  invite: BotInvite;
  search: BotInviteSearch;
}

export const BotInviteLink = observer(
  ({ invite, search, attributes, children }: Props) => {
    const { t } = useTranslation("space");
    const navigate = useNavigate();
    const { data: install } = useBotInstall(invite.applicationId, {
      staleTime: 60_000
    });

    const permissions = invite.permissions ?? install?.defaultPermissions;
    const requestedFlags =
      permissions === undefined
        ? null
        : BitField.fromString(permissionFlags, permissions).toArray();

    const permissionList = requestedFlags && (
      <Stack direction="column" spacing={1}>
        {requestedFlags.length > 0 ? (
          <>
            <Typography level="body-xs" fontWeight="bold">
              {t("addBot.permissions")}
            </Typography>
            <Stack
              display="grid"
              columnGap={4}
              rowGap={1}
              css={{
                gridTemplateColumns:
                  requestedFlags.length > MAX_SINGLE_COLUMN
                    ? "repeat(2, auto)"
                    : "auto"
              }}
            >
              {requestedFlags.map((flag) => (
                <Typography key={flag} level="body-xs">
                  {permissionLabel(flag, t)}
                </Typography>
              ))}
            </Stack>
          </>
        ) : (
          <Typography level="body-xs">{t("addBot.noPermissions")}</Typography>
        )}
      </Stack>
    );

    const isUserInstall =
      invite.integrationType === ApplicationIntegrationType.UserInstall ||
      (!!install &&
        !install.integrationTypes.includes(
          ApplicationIntegrationType.SpaceInstall
        ));

    return (
      <LinkPill
        attributes={attributes}
        tooltip={
          isUserInstall ? (
            <Typography level="body-xs">{t("addBot.userHint")}</Typography>
          ) : (
            permissionList
          )
        }
        onOpen={() => navigate({ to: "/oauth2/authorize", search })}
        content={
          <>
            {install && <UserAvatar user={install.bot} size={16} />}
            <Typography lineHeight={1}>
              {install?.bot.globalName ??
                install?.application.name ??
                t("addBot.add")}
            </Typography>
            <CaretRightIcon size={10} />
            <RobotIcon weight="fill" size={14} />
          </>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
