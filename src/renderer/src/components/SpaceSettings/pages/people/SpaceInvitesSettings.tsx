import { ChannelName } from "@components/Channel/ChannelName";
import { AnimatedStack } from "@components/Animated/AnimatedStack";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { SpaceInviteToSpaceModal } from "@components/Space/SpaceInviteToSpaceModal";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import type { Theme } from "@emotion/react";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import {
  Button,
  ButtonGroup,
  Divider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { IconButton } from "@components/IconButton";
import { type Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isElectron } from "@utils/index";
import { useQuery } from "@tanstack/react-query";
import { ClipboardIcon, TrashIcon } from "@phosphor-icons/react";
import { useAppStore } from "@hooks/useStores";
import { Tooltip } from "@components/Tooltip";
import { canSpaceUseVanity } from "@mutualzz/bitfield";
import { SpaceVanitySection } from "./SpaceVanitySection";

interface Props {
  space: Space;
}

interface InviteItemProps {
  theme: Theme;
  invite: Invite;
  last: boolean;
  now: Date;
}

function pad(num: number) {
  return num.toString().padStart(2, "0");
}

const formatCountdown = (expiresAt: Date, now: Date, expiredLabel: string) => {
  const diff = dayjs(expiresAt).diff(dayjs(now));
  if (diff <= 0) return expiredLabel;
  const dur = dayjs.duration(diff);
  const days = pad(dur.days());
  const hours = pad(dur.hours());
  const minutes = pad(dur.minutes());
  const seconds = pad(dur.seconds());
  return `${days}:${hours}:${minutes}:${seconds}`;
};

const InviteItem = observer(({ theme, invite, last, now }: InviteItemProps) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const [hover, setHover] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyInviteLink = async () => {
    if (isElectron) await window.api.clipboard.write(invite.url);
    else await navigator.clipboard.writeText(invite.url);

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <AnimatedStack
        flex={1}
        direction="row"
        alignItems="center"
        spacing={2}
        p="1rem"
        whileHover={{
          background: formatColor(dynamicElevation(theme.colors.surface, 5), {
            alpha: 50,
            format: "hexa"
          })
        }}
        onMouseOver={() => setHover(true)}
        onMouseOut={() => setHover(false)}
      >
        <Stack flex={1} direction="row" alignItems="center" spacing={2}>
          {invite.inviter && (
            <>
              <UserAvatar
                user={invite.inviter}
                member={app.spaces.active?.members.get(invite.inviterId)}
              />
              <Stack direction="column">
                <Typography>{invite.inviter.displayName}</Typography>
                {invite.channel && (
                  <Typography level="body-xs" textColor="muted">
                    <ChannelName
                      prefix="#"
                      name={invite.channel.name}
                      spaceId={invite.channel.spaceId}
                    />
                  </Typography>
                )}
              </Stack>
            </>
          )}
        </Stack>
        <Stack direction="row" flex={1}>
          <Typography fontFamily="monospace">{invite.code}</Typography>
          <Tooltip
            content={
              copied
                ? t("invites.copiedToClipboard")
                : t("invites.copyInviteUrl")
            }
          >
            <IconButton
              variant="plain"
              size="sm"
              css={{
                padding: 0,
                marginLeft: "0.5rem"
              }}
              onClick={copyInviteLink}
            >
              <ClipboardIcon weight="fill" />
            </IconButton>
          </Tooltip>
        </Stack>
        <Typography flex={1} fontFamily="monospace">
          {invite.uses}
          {invite.maxUses === 0 ? "" : ` / ${invite.maxUses}`}
        </Typography>
        <Stack justifyContent="space-between" flex={1} fontFamily="monospace">
          <Typography fontFamily="monospace">
            {invite.expiresAt ? (
              <time dateTime={invite.expiresAt.toISOString()}>
                {formatCountdown(invite.expiresAt, now, t("invites.expired"))}
              </time>
            ) : (
              "∞"
            )}
          </Typography>
          {hover && (
            <IconButton
              onClick={() => invite.delete()}
              color="danger"
              size="sm"
            >
              <TrashIcon weight="fill" />
            </IconButton>
          )}
        </Stack>
      </AnimatedStack>
      {!last && (
        <Divider
          lineColor="muted"
          css={{
            opacity: 0.25
          }}
        />
      )}
    </>
  );
});

export const SpaceInvitesSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { openModal } = useModal();

  const invites = space.inviteList;
  const canEditVanity =
    (canSpaceUseVanity(space.flags.toBigInt()) || !!space.vanityCode) &&
    space.members.me?.hasPermission("ManageSpace");

  useQuery({
    queryKey: ["space-invites", space.id],
    queryFn: async () => space.fetchInvites()
  });

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Stack direction="column" spacing={4}>
      {canEditVanity && <SpaceVanitySection space={space} />}
      <Stack alignItems="center" justifyContent="space-between">
        <Typography level="title-sm" fontWeight={700}>
          {t("invites.activeLinks")}
        </Typography>
        <ButtonGroup spacing={10}>
          <Button
            onClick={() => space.deleteAll()}
            color="danger"
            variant="soft"
            disabled={space.invites.size === 0}
          >
            {t("actions.deleteAllInvites")}
          </Button>
          <Button
            onClick={() =>
              openModal(
                `invite-to-space-${space.id}`,
                <SpaceInviteToSpaceModal space={space} />
              )
            }
          >
            {t("actions.createInviteLink")}
          </Button>
        </ButtonGroup>
      </Stack>
      <SettingsCard px={0} py={0} spacing={0} overflow="hidden">
        {invites.length > 0 && (
          <Stack direction="column" spacing={2} pt={2.5}>
            <Stack
              flex={1}
              direction="row"
              alignItems="center"
              spacing={2}
              px="1rem"
            >
              <Typography flex={1}>{t("invites.columns.inviter")}</Typography>
              <Typography flex={1}>
                {t("invites.columns.inviteCode")}
              </Typography>
              <Typography flex={1}>{t("invites.columns.uses")}</Typography>
              <Typography flex={1}>{t("invites.columns.expires")}</Typography>
            </Stack>
            <Divider
              lineColor="muted"
              css={{
                opacity: 0.25
              }}
            />
          </Stack>
        )}

        {invites.length === 0 && (
          <Stack justifyContent="center" alignItems="center" py="4rem">
            <Typography textAlign="center" textColor="muted">
              {t("invites.empty")}
            </Typography>
          </Stack>
        )}
        <Stack direction="column" justifyContent="center">
          {invites.length > 0 &&
            invites.map((invite, i) => (
              <InviteItem
                theme={theme}
                key={invite.code}
                invite={invite}
                last={i === invites.length - 1}
                now={now}
              />
            ))}
        </Stack>
      </SettingsCard>
    </Stack>
  );
});
