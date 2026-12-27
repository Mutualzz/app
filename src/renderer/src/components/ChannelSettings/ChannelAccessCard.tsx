import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { RoleName } from "@components/Role/RoleName";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import type { ChannelAccess, ChannelAccessEntry } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import { Divider, IconSlot, Stack, Typography } from "@mutualzz/ui-web";
import { ShieldIcon, XIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface AccessRowProps {
  icon: ReactNode;
  name: ReactNode;
  note?: string;
  onRemove?: () => void;
}

const AccessRow = ({ icon, name, note, onRemove }: AccessRowProps) => {
  const { t } = useTranslation("space");

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      minWidth={0}
      minHeight={28}
    >
      {icon}
      <Typography
        level="body-sm"
        flex={1}
        minWidth={0}
        css={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}
      >
        {name}
      </Typography>
      {note && (
        <Typography level="body-xs" textColor="muted">
          {note}
        </Typography>
      )}
      {onRemove && (
        <Tooltip content={t("channels.permissions.removeAccess")}>
          <IconButton
            size="sm"
            color="danger"
            aria-label={t("channels.permissions.removeAccess")}
            onClick={onRemove}
          >
            <XIcon />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
};

interface Props {
  space: Space;
  channel: Channel;
  access: ChannelAccess;
  disabled: boolean;
  onPrivateChange: (isPrivate: boolean) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
}

export const ChannelAccessCard = observer(
  ({
    space,
    channel,
    access,
    disabled,
    onPrivateChange,
    onAdd,
    onRemove
  }: Props) => {
    const { t } = useTranslation(["space", "chat"]);
    const isCategory = channel.type === ChannelType.Category;

    const roleEntries = access.entries
      .filter((entry) => entry.kind === "role")
      .sort(
        (first, second) =>
          (space.roles.get(second.id)?.position ?? 0) -
          (space.roles.get(first.id)?.position ?? 0)
      );
    const memberEntries = access.entries.filter(
      (entry) => entry.kind === "member" && entry.id !== space.ownerId
    );
    const owner = space.members.get(space.ownerId);

    const renderRole = (entry: ChannelAccessEntry) => {
      const role = space.roles.get(entry.id);
      return (
        <AccessRow
          key={entry.key}
          icon={
            <IconSlot size={18}>
              <ShieldIcon weight="fill" color={role?.color} />
            </IconSlot>
          }
          name={<RoleName name={role?.name ?? entry.id} spaceId={space.id} />}
          note={
            entry.isAdministrator
              ? t("space:roles.permissions.flags.Administrator.label")
              : undefined
          }
          onRemove={
            entry.isAdministrator || disabled
              ? undefined
              : () => onRemove(entry.key)
          }
        />
      );
    };

    return (
      <SettingsCard spacing={3}>
        <SettingsToggleRow
          title={t(
            isCategory
              ? "space:channels.permissions.privateCategory"
              : "space:channels.permissions.private"
          )}
          description={t(
            isCategory
              ? "space:channels.permissions.privateCategoryHint"
              : "space:channels.permissions.privateHint"
          )}
          checked={access.isPrivate}
          disabled={disabled}
          onChange={onPrivateChange}
        />

        {access.isPrivate && (
          <>
            <Divider lineColor="muted" css={{ opacity: 0.25 }} />
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Typography level="body-md" fontWeight="bold">
                {t("space:channels.permissions.whoCanAccess")}
              </Typography>
              <Button
                color="primary"
                size="sm"
                disabled={disabled}
                onClick={onAdd}
              >
                {t("space:channels.permissions.addTargets")}
              </Button>
            </Stack>

            {roleEntries.length > 0 && (
              <Stack direction="column" spacing={1}>
                <Typography level="body-xs" textColor="muted">
                  {t("space:channels.permissions.roles")}
                </Typography>
                {roleEntries.map(renderRole)}
              </Stack>
            )}

            <Stack direction="column" spacing={1}>
              <Typography level="body-xs" textColor="muted">
                {t("space:channels.permissions.members")}
              </Typography>
              <AccessRow
                icon={
                  <UserAvatar user={owner?.user} size={18} disableContextMenu />
                }
                name={owner?.displayName ?? space.ownerId}
                note={t("chat:owner")}
              />
              {memberEntries.map((entry) => {
                const member = space.members.get(entry.id);
                return (
                  <AccessRow
                    key={entry.key}
                    icon={
                      <UserAvatar
                        user={member?.user}
                        size={18}
                        disableContextMenu
                      />
                    }
                    name={member?.displayName ?? entry.id}
                    onRemove={disabled ? undefined : () => onRemove(entry.key)}
                  />
                );
              })}
            </Stack>
          </>
        )}
      </SettingsCard>
    );
  }
);
