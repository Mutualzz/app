import { Button } from "@components/Button";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { PermissionStateButton } from "@components/Permissions/PermissionStateButton";
import {
  ROLE_MEMBER_PICKER_ID,
  RoleMemberPicker
} from "@components/Permissions/RoleMemberPicker";
import { RoleName } from "@components/Role/RoleName";
import { ModalField } from "@components/SpaceSettings/pages/people/onboarding/OnboardingAnswerModal";
import { onboardingChannelItems } from "@components/SpaceSettings/pages/people/onboarding/OnboardingChecklists";
import { OnboardingChipPicker } from "@components/SpaceSettings/pages/people/onboarding/OnboardingChipPicker";
import { getName } from "@components/Commands/commandNames";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { hasAll, permissionFlags } from "@mutualzz/bitfield";
import { formatRestError, makeKey } from "@mutualzz/client";
import {
  type APIApplicationCommand,
  type APICommandPermission,
  type APICommandPermissions,
  type APISpaceBotCommands,
  ApplicationCommandType,
  CommandPermissionType,
  MAX_COMMAND_PERMISSIONS
} from "@mutualzz/types";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import {
  Box,
  CircularProgress,
  IconSlot,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  ChatIcon,
  HashIcon,
  PlusIcon,
  ShieldIcon,
  TerminalIcon,
  TrashIcon,
  UserIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  ALL_COMMANDS,
  BOT_COMMANDS_MODAL_ID,
  findPermission,
  havePermissionsChanged,
  isEveryTarget,
  type PermissionDrafts,
  type PermissionTarget,
  savedPermissions,
  setPermission,
  spaceBotCommandsKey
} from "./botCommandPermissions.utils";

const COMMAND_LIST_WIDTH = 200;

const COMMAND_ICONS: Record<ApplicationCommandType, ReactNode> = {
  [ApplicationCommandType.Slash]: <TerminalIcon weight="bold" />,
  [ApplicationCommandType.User]: <UserIcon weight="fill" />,
  [ApplicationCommandType.Message]: <ChatIcon weight="fill" />
};

const commandLabel = (command: APIApplicationCommand) =>
  command.type === ApplicationCommandType.Slash
    ? `/${getName(command)}`
    : getName(command);

interface CommandItemProps {
  icon?: ReactNode;
  label: string;
  selected: boolean;
  dirty: boolean;
  onClick: () => void;
}

const CommandItem = ({
  icon,
  label,
  selected,
  dirty,
  onClick
}: CommandItemProps) => {
  const { theme } = useTheme();

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      css={{
        display: "flex",
        alignItems: "center",
        gap: theme.spacing(1.5),
        margin: 0,
        padding: `${theme.spacing(1.25)} ${theme.spacing(1.5)}`,
        width: "100%",
        border: "none",
        borderRadius: 6,
        color: "inherit",
        font: "inherit",
        textAlign: "left",
        cursor: "pointer",
        background: selected
          ? formatColor(dynamicElevation(theme.colors.surface, 6), {
              alpha: 80,
              format: "hexa"
            })
          : "transparent",
        "&:hover": {
          background: formatColor(
            dynamicElevation(theme.colors.surface, selected ? 6 : 4),
            { alpha: selected ? 80 : 60, format: "hexa" }
          )
        }
      }}
    >
      {icon && (
        <IconSlot size={14} css={{ flexShrink: 0, opacity: 0.7 }}>
          {icon}
        </IconSlot>
      )}
      <Typography
        level="body-sm"
        flex={1}
        minWidth={0}
        overflow="hidden"
        textOverflow="ellipsis"
        whiteSpace="nowrap"
      >
        {label}
      </Typography>
      {dirty && (
        <Box
          width={6}
          height={6}
          borderRadius="50%"
          flexShrink={0}
          css={{ background: theme.colors.warning }}
        />
      )}
    </button>
  );
};

interface TargetRowProps {
  space: Space;
  target: PermissionTarget;
  allow: boolean | undefined;
  disabled: boolean;
  onChange: (allow: boolean | null) => void;
}

const TargetRow = observer(
  ({ space, target, allow, disabled, onChange }: TargetRowProps) => {
    const { t } = useTranslation("space");
    const { type, targetId } = target;
    const isEvery = isEveryTarget(target, space.id);

    const role =
      type === CommandPermissionType.Role
        ? space.roles.get(targetId)
        : undefined;
    const member =
      type === CommandPermissionType.Member
        ? space.members.get(targetId)
        : undefined;
    const channel =
      type === CommandPermissionType.Channel
        ? space.channels.find(({ id }) => id === targetId)
        : undefined;

    const change = (next: boolean) => {
      if (allow !== next) onChange(next);
      else if (isEvery) onChange(null);
    };

    return (
      <Stack direction="row" alignItems="center" spacing={1.5}>
        {type === CommandPermissionType.Role && (
          <IconSlot size={16} css={{ flexShrink: 0 }}>
            <ShieldIcon weight="fill" color={role?.color} />
          </IconSlot>
        )}
        {type === CommandPermissionType.Member && (
          <UserAvatar user={member?.user} size={18} disableContextMenu />
        )}
        {type === CommandPermissionType.Channel && (
          <IconSlot size={16} css={{ flexShrink: 0 }}>
            {channel ? <ChannelEntityIcon channel={channel} /> : <HashIcon />}
          </IconSlot>
        )}
        <Typography
          level="body-sm"
          flex={1}
          minWidth={0}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {type === CommandPermissionType.Role && (
            <RoleName name={role?.name ?? targetId} spaceId={space.id} />
          )}
          {type === CommandPermissionType.Member &&
            (member?.displayName ?? targetId)}
          {type === CommandPermissionType.Channel &&
            (isEvery ? (
              t("bots.commandPermissions.allChannels")
            ) : (
              <ChannelName name={channel?.name} spaceId={space.id} />
            ))}
        </Typography>
        <PermissionStateButton
          state="allow"
          label={t("bots.commandPermissions.allow")}
          active={allow === true}
          disabled={disabled}
          onClick={() => change(true)}
        />
        <PermissionStateButton
          state="deny"
          label={t("bots.commandPermissions.deny")}
          active={allow === false}
          disabled={disabled}
          onClick={() => change(false)}
        />
        <IconButton
          size="sm"
          variant="plain"
          color="danger"
          aria-label={t("bots.commandPermissions.remove")}
          disabled={disabled}
          onClick={() => onChange(null)}
          css={{ flexShrink: 0, visibility: isEvery ? "hidden" : "visible" }}
        >
          <TrashIcon size={12} weight="fill" />
        </IconButton>
      </Stack>
    );
  }
);

interface Props {
  space: Space;
  applicationId: string;
  botName: string;
}

export const BotCommandPermissionsModal = observer(
  ({ space, applicationId, botName }: Props) => {
    const app = useAppStore();
    const { t, i18n } = useTranslation(["space", "common"]);
    const { openModal, closeModal } = useModal();
    const queryClient = useQueryClient();
    const [selectedKey, setSelectedKey] = useState(ALL_COMMANDS);
    const [drafts, setDrafts] = useState<PermissionDrafts>({});

    const queryKey = [
      ...spaceBotCommandsKey(space.id, applicationId),
      i18n.language
    ];
    const base = `/spaces/${space.id}/bots/${applicationId}`;
    const { data, isError } = useQuery({
      queryKey,
      queryFn: () =>
        app.rest.get<APISpaceBotCommands>(
          `${base}/commands?locale=${i18n.language}`
        ),
      staleTime: 0
    });

    const dirtyKeys = data
      ? Object.keys(drafts).filter(
          (key) =>
            (key === ALL_COMMANDS ||
              data.commands.some(({ id }) => id === key)) &&
            havePermissionsChanged(savedPermissions(data, key), drafts[key])
        )
      : [];

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: async () => {
        for (const key of dirtyKeys)
          await app.rest.put<
            APICommandPermissions,
            { permissions: APICommandPermission[] }
          >(
            key === ALL_COMMANDS
              ? `${base}/permissions`
              : `${base}/commands/${key}/permissions`,
            { permissions: drafts[key] }
          );
      },
      onSuccess: () => {
        toast.success(t("bots.commandPermissions.saved"));
        closeModal(BOT_COMMANDS_MODAL_ID);
      },
      onError: (error) =>
        toast.error(formatRestError(error, t("profile.genericError"))),
      onSettled: () => {
        void queryClient.invalidateQueries({
          queryKey: spaceBotCommandsKey(space.id, applicationId)
        });
        void queryClient.invalidateQueries({ queryKey: ["channel-commands"] });
      }
    });

    const selectedCommand = data?.commands.find(({ id }) => id === selectedKey);
    const activeKey = selectedCommand ? selectedKey : ALL_COMMANDS;
    const permissions = data
      ? (drafts[activeKey] ?? savedPermissions(data, activeKey))
      : [];

    const neededBits = BigInt(selectedCommand?.defaultPermissions ?? 0);
    const neededLabels = Object.entries(permissionFlags)
      .filter(([, bit]) => (neededBits & bit) === bit)
      .map(([flag]) =>
        t(`roles.permissions.flags.${flag}.label`, { defaultValue: flag })
      );
    const canEdit = hasAll(
      space.members.me?.basePermissions.bits ?? 0n,
      neededBits
    );
    const isFull = permissions.length >= MAX_COMMAND_PERMISSIONS;

    const change = (target: PermissionTarget, allow: boolean | null) => {
      if (!data) return;
      setDrafts((current) => ({
        ...current,
        [activeKey]: setPermission(
          current[activeKey] ?? savedPermissions(data, activeKey),
          target,
          allow
        )
      }));
    };

    const everyone: PermissionTarget = {
      type: CommandPermissionType.Role,
      targetId: space.id
    };
    const allChannels: PermissionTarget = {
      type: CommandPermissionType.Channel,
      targetId: space.id
    };
    const listed = permissions.filter(
      (permission) => !isEveryTarget(permission, space.id)
    );
    const memberTargets = [
      everyone,
      ...listed.filter(({ type }) => type !== CommandPermissionType.Channel)
    ];
    const channelTargets = [
      allChannels,
      ...listed.filter(({ type }) => type === CommandPermissionType.Channel)
    ];

    const targetRow = ({ type, targetId }: PermissionTarget) => (
      <TargetRow
        key={`${activeKey}:${type}:${targetId}`}
        space={space}
        target={{ type, targetId }}
        allow={findPermission(permissions, { type, targetId })?.allow}
        disabled={!canEdit || saving}
        onChange={(allow) => change({ type, targetId }, allow)}
      />
    );

    const openMemberPicker = () =>
      openModal(
        ROLE_MEMBER_PICKER_ID,
        <RoleMemberPicker
          title={t("channels.permissions.addTargets")}
          space={space}
          existing={
            new Set([
              makeKey(space.ownerId, "member"),
              ...memberTargets.map(({ type, targetId }) =>
                makeKey(
                  targetId,
                  type === CommandPermissionType.Role ? "role" : "member"
                )
              )
            ])
          }
          onAdd={(targetId, kind) =>
            change(
              {
                type:
                  kind === "role"
                    ? CommandPermissionType.Role
                    : CommandPermissionType.Member,
                targetId
              },
              true
            )
          }
        />
      );

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={4}
        width={720}
        maxWidth="90vw"
        maxHeight="85vh"
      >
        <Stack direction="column" spacing={0.5}>
          <Typography level="h5" fontWeight="bold">
            {t("bots.commandPermissions.title")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("bots.commandPermissions.description", { name: botName })}
          </Typography>
        </Stack>

        {!data && (
          <Stack justifyContent="center" py={6}>
            {isError ? (
              <Typography level="body-sm" color="danger">
                {t("bots.commandPermissions.loadError")}
              </Typography>
            ) : (
              <CircularProgress size="sm" />
            )}
          </Stack>
        )}

        {data && data.commands.length === 0 && (
          <Typography textColor="muted" textAlign="center" py={6}>
            {t("bots.commandPermissions.noCommands")}
          </Typography>
        )}

        {data && data.commands.length > 0 && (
          <Stack direction="row" spacing={4} minHeight={0}>
            <Stack
              direction="column"
              spacing={0.5}
              width={COMMAND_LIST_WIDTH}
              flexShrink={0}
              overflow="auto"
            >
              <CommandItem
                label={t("bots.commandPermissions.allCommands")}
                selected={activeKey === ALL_COMMANDS}
                dirty={dirtyKeys.includes(ALL_COMMANDS)}
                onClick={() => setSelectedKey(ALL_COMMANDS)}
              />
              {data.commands.map((command) => (
                <CommandItem
                  key={command.id}
                  icon={COMMAND_ICONS[command.type]}
                  label={commandLabel(command)}
                  selected={activeKey === command.id}
                  dirty={dirtyKeys.includes(command.id)}
                  onClick={() => setSelectedKey(command.id)}
                />
              ))}
            </Stack>

            <Stack
              direction="column"
              spacing={4}
              flex={1}
              minWidth={0}
              overflow="auto"
            >
              <Stack direction="column" spacing={0.5}>
                <Typography level="body-md" fontWeight="bold">
                  {selectedCommand
                    ? commandLabel(selectedCommand)
                    : t("bots.commandPermissions.allCommands")}
                </Typography>
                <Typography level="body-sm" textColor="muted">
                  {selectedCommand
                    ? t("bots.commandPermissions.commandHint")
                    : t("bots.commandPermissions.allCommandsHint")}
                </Typography>
                {neededLabels.length > 0 && (
                  <Typography level="body-sm" textColor="muted">
                    {t("bots.commandPermissions.needs", {
                      permissions: neededLabels.join(", ")
                    })}
                  </Typography>
                )}
                {!canEdit && (
                  <Typography level="body-sm" color="warning">
                    {t("bots.commandPermissions.missingPermissions")}
                  </Typography>
                )}
              </Stack>

              <ModalField label={t("bots.commandPermissions.rolesAndMembers")}>
                <Stack direction="column" spacing={1.5}>
                  {memberTargets.map(targetRow)}
                  {canEdit && !isFull && (
                    <Button
                      size="sm"
                      variant="soft"
                      color="neutral"
                      disabled={saving}
                      startDecorator={<PlusIcon weight="bold" />}
                      onClick={openMemberPicker}
                      css={{ alignSelf: "flex-start" }}
                    >
                      {t("channels.permissions.addTargets")}
                    </Button>
                  )}
                </Stack>
              </ModalField>

              <ModalField label={t("bots.commandPermissions.channels")}>
                <Stack direction="column" spacing={1.5}>
                  {channelTargets.map(targetRow)}
                  {canEdit && !isFull && !saving && (
                    <OnboardingChipPicker
                      items={onboardingChannelItems(space, "").filter(
                        (item) =>
                          !item.header &&
                          !channelTargets.some(
                            ({ targetId }) => targetId === item.id
                          )
                      )}
                      selected={[]}
                      max={1}
                      addLabel={t("automod.editor.addChannel")}
                      searchPlaceholder={t("automod.editor.searchChannels")}
                      emptyLabel={t("automod.editor.noMatches")}
                      onChange={([targetId]) =>
                        change(
                          { type: CommandPermissionType.Channel, targetId },
                          true
                        )
                      }
                    />
                  )}
                </Stack>
              </ModalField>
            </Stack>
          </Stack>
        )}

        <Stack direction="row" justifyContent="flex-end" spacing={1.25}>
          <Button
            color="neutral"
            onClick={() => closeModal(BOT_COMMANDS_MODAL_ID)}
          >
            {t("common:cancel")}
          </Button>
          <Button
            color="primary"
            disabled={dirtyKeys.length === 0 || saving}
            loading={saving}
            onClick={() => save()}
          >
            {t("common:save")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);
