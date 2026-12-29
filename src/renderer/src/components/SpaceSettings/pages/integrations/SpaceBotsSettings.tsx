import { Button } from "@components/Button";
import { MemberKick } from "@components/Modals/MemberKick";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { BotTag } from "@components/User/BotTag";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { BotCommandPermissionsModal } from "./BotCommandPermissionsModal";
import { BOT_COMMANDS_MODAL_ID } from "./botCommandPermissions.utils";

interface BotRowProps {
  space: Space;
  role: Role;
}

const BotRow = observer(({ space, role }: BotRowProps) => {
  const { t } = useTranslation("space");
  const { openModal } = useModal();
  const member = role.botUserId ? space.members.get(role.botUserId) : undefined;
  const { botUserId } = role;
  const canManage = !!space.members.me?.hasPermission("ManageSpace");
  const canRemove =
    !!member && !!space.members.me?.canManageMember(member, "KickMembers");

  return (
    <Stack direction="row" alignItems="center" spacing={2}>
      <UserAvatar user={member?.user} member={member} />
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        flex={1}
        minWidth={0}
      >
        <Typography
          fontWeight={500}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {member?.displayName ?? role.name}
        </Typography>
        <BotTag user={member?.user} />
      </Stack>
      {canManage && botUserId && (
        <Button
          size="sm"
          variant="soft"
          color="neutral"
          onClick={() =>
            openModal(
              BOT_COMMANDS_MODAL_ID,
              <BotCommandPermissionsModal
                space={space}
                applicationId={botUserId}
                botName={member?.displayName ?? role.name}
              />
            )
          }
        >
          {t("bots.commandPermissions.manage")}
        </Button>
      )}
      {canRemove && (
        <Button
          size="sm"
          variant="outlined"
          color="danger"
          onClick={() =>
            openModal(
              `remove-bot-${member.userId}`,
              <MemberKick space={space} member={member} />
            )
          }
        >
          {t("bots.remove")}
        </Button>
      )}
    </Stack>
  );
});

interface Props {
  space: Space;
}

export const SpaceBotsSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const botRoles = space.roles.byHierarchy.filter((role) => role.botUserId);

  return (
    <SettingsCard spacing={2.5}>
      {botRoles.length === 0 && (
        <Stack justifyContent="center" alignItems="center" py={16}>
          <Typography textAlign="center" textColor="muted">
            {t("bots.empty")}
          </Typography>
        </Stack>
      )}
      {botRoles.map((role) => (
        <BotRow key={role.id} space={space} role={role} />
      ))}
    </SettingsCard>
  );
});
