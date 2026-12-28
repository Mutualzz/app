import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { Tooltip } from "@components/Tooltip";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import {
  everyoneCanView,
  isOnboardingChannel,
  isRoleSafeForOnboarding
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { ChannelType } from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import {
  Box,
  Checkbox,
  Divider,
  IconSlot,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ChipPickerItem } from "./OnboardingChipPicker";

const byPosition = (first: Channel, second: Channel) =>
  (first.position ?? 0) - (second.position ?? 0);

interface ChannelGroup {
  category: Channel | null;
  channels: Channel[];
}

export const groupOnboardingChannels = (space: Space): ChannelGroup[] => {
  const listed = space.channels.filter(isOnboardingChannel);
  const groups: ChannelGroup[] = [];
  const uncategorized = listed
    .filter((channel) => !channel.parentId)
    .sort(byPosition);
  if (uncategorized.length > 0)
    groups.push({ category: null, channels: uncategorized });
  for (const category of space.channels
    .filter((channel) => channel.type === ChannelType.Category)
    .sort(byPosition)) {
    const channels = listed
      .filter((channel) => channel.parentId === category.id)
      .sort(byPosition);
    if (channels.length > 0) groups.push({ category, channels });
  }
  return groups;
};

const toggleId = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];

interface DefaultChannelRowProps {
  space: Space;
  channel: Channel;
  checked: boolean;
  disabledReason: string | null;
  onToggle: () => void;
}

const DefaultChannelRow = ({
  space,
  channel,
  checked,
  disabledReason,
  onToggle
}: DefaultChannelRowProps) => {
  const blocked = !!disabledReason && !checked;
  const row = (
    <Stack
      direction="row"
      alignItems="center"
      spacing={2}
      role="checkbox"
      aria-checked={checked}
      aria-disabled={blocked}
      tabIndex={blocked ? -1 : 0}
      css={{
        cursor: blocked ? "not-allowed" : "pointer",
        opacity: blocked ? 0.5 : 1
      }}
      onClick={() => {
        if (!blocked) onToggle();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (blocked || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        onToggle();
      }}
    >
      <IconSlot size={20} css={{ flexShrink: 0 }}>
        <ChannelEntityIcon channel={channel} />
      </IconSlot>
      <Stack direction="column" flex={1} minWidth={0}>
        <Typography
          level="body-md"
          fontWeight="bold"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          <ChannelName name={channel.name} spaceId={space.id} />
        </Typography>
        {channel.topic && (
          <Typography
            level="body-sm"
            textColor="muted"
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
            css={{ pointerEvents: "none" }}
          >
            <MarkdownRenderer
              role="channel"
              textColor="inherit"
              value={channel.topic}
              spaceId={space.id}
            />
          </Typography>
        )}
      </Stack>
      <span
        css={{ display: "inline-flex" }}
        onClick={(event) => event.stopPropagation()}
      >
        <Checkbox
          checked={checked}
          disabled={blocked}
          tabIndex={-1}
          aria-hidden
          onChange={onToggle}
        />
      </span>
    </Stack>
  );
  if (!disabledReason) return row;
  return (
    <Tooltip content={disabledReason} placement="left">
      <div>{row}</div>
    </Tooltip>
  );
};

interface GroupHeaderProps {
  label: ReactNode;
  eligibleIds: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

const GroupHeader = ({
  label,
  eligibleIds,
  selected,
  onChange
}: GroupHeaderProps) => {
  const pickedCount = eligibleIds.filter((id) => selected.includes(id)).length;
  const allPicked =
    eligibleIds.length > 0 && pickedCount === eligibleIds.length;
  return (
    <Stack direction="row" alignItems="center" spacing={2} pr={2.5}>
      <Typography
        level="body-sm"
        fontWeight={600}
        textColor="secondary"
        flex={1}
        minWidth={0}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        {label}
      </Typography>
      {eligibleIds.length > 0 && (
        <Checkbox
          checked={allPicked}
          indeterminate={pickedCount > 0 && !allPicked}
          aria-label={typeof label === "string" ? label : undefined}
          onChange={() =>
            onChange(
              allPicked
                ? selected.filter((id) => !eligibleIds.includes(id))
                : [...new Set([...selected, ...eligibleIds])]
            )
          }
        />
      )}
    </Stack>
  );
};

interface ChannelSummaryProps {
  space: Space;
  selected: string[];
  sendable: number;
}

export const OnboardingChannelSummary = observer(
  ({ space, selected, sendable }: ChannelSummaryProps) => {
    const { t } = useTranslation("space");
    const groups = groupOnboardingChannels(space)
      .map((group) => ({
        ...group,
        channels: group.channels.filter((channel) =>
          selected.includes(channel.id)
        )
      }))
      .filter((group) => group.channels.length > 0);
    const total = groups.reduce((sum, group) => sum + group.channels.length, 0);

    return (
      <SettingsCard spacing={2}>
        <Stack direction="row" spacing={1.5}>
          <Typography
            level="body-xs"
            fontWeight={700}
            color="primary"
            variant="plain"
          >
            {t("onboarding.settings.summaryChattable", { number: sendable })}
          </Typography>
          <Typography level="body-xs" fontWeight={700}>
            {t("onboarding.settings.summaryTotal", { number: total })}
          </Typography>
        </Stack>
        <Typography level="body-xs" textColor="muted">
          {t("onboarding.settings.summaryHint")}
        </Typography>
        <Divider lineColor="muted" css={{ opacity: 0.25 }} />
        {groups.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("onboarding.settings.summaryEmpty")}
          </Typography>
        ) : (
          <Stack direction="column" spacing={1.5}>
            {groups.map((group) => (
              <Stack
                key={group.category?.id ?? "uncategorized"}
                direction="column"
                spacing={0.5}
              >
                {group.category && (
                  <Typography
                    level="body-xs"
                    fontWeight={700}
                    textColor="secondary"
                    whiteSpace="nowrap"
                    overflow="hidden"
                    textOverflow="ellipsis"
                  >
                    <ChannelName
                      name={group.category.name}
                      spaceId={space.id}
                    />
                  </Typography>
                )}
                {group.channels.map((channel) => (
                  <Stack
                    key={channel.id}
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    minWidth={0}
                  >
                    <IconSlot size={16} css={{ flexShrink: 0, opacity: 0.7 }}>
                      <ChannelEntityIcon channel={channel} />
                    </IconSlot>
                    <Typography
                      level="body-sm"
                      fontWeight={600}
                      whiteSpace="nowrap"
                      overflow="hidden"
                      textOverflow="ellipsis"
                    >
                      <ChannelName name={channel.name} spaceId={space.id} />
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            ))}
          </Stack>
        )}
      </SettingsCard>
    );
  }
);

interface DefaultChannelsProps {
  space: Space;
  selected: string[];
  onChange: (selected: string[]) => void;
}

export const OnboardingDefaultChannels = observer(
  ({ space, selected, onChange }: DefaultChannelsProps) => {
    const { t } = useTranslation("space");
    const groups = groupOnboardingChannels(space);

    if (groups.length === 0)
      return (
        <Typography level="body-sm" textColor="muted">
          {t("onboarding.settings.noChannels")}
        </Typography>
      );

    return (
      <Stack direction="column" spacing={4}>
        {groups.map((group) => (
          <Stack
            key={group.category?.id ?? "uncategorized"}
            direction="column"
            spacing={2}
          >
            <GroupHeader
              label={
                group.category ? (
                  <ChannelName name={group.category.name} spaceId={space.id} />
                ) : (
                  t("onboarding.settings.uncategorized")
                )
              }
              eligibleIds={group.channels
                .filter((channel) => everyoneCanView(space, channel))
                .map((channel) => channel.id)}
              selected={selected}
              onChange={onChange}
            />
            <SettingsSection>
              {group.channels.map((channel) => (
                <DefaultChannelRow
                  key={channel.id}
                  space={space}
                  channel={channel}
                  checked={selected.includes(channel.id)}
                  disabledReason={
                    everyoneCanView(space, channel)
                      ? null
                      : t("onboarding.settings.notVisibleToEveryone")
                  }
                  onToggle={() => onChange(toggleId(selected, channel.id))}
                />
              ))}
            </SettingsSection>
          </Stack>
        ))}
      </Stack>
    );
  }
);

export const onboardingChannelItems = (
  space: Space,
  categoryHint: string
): ChipPickerItem[] =>
  groupOnboardingChannels(space).flatMap((group) => [
    ...(group.category
      ? [
          {
            id: group.category.id,
            label: (
              <ChannelName name={group.category.name} spaceId={space.id} />
            ),
            hint: categoryHint,
            header: true,
            searchText: group.category.name ?? "",
            icon: (
              <IconSlot size={16} css={{ flexShrink: 0 }}>
                <ChannelEntityIcon channel={group.category} />
              </IconSlot>
            ),
            groupKey: group.category.id,
            groupLabel: (
              <ChannelName name={group.category.name} spaceId={space.id} />
            )
          }
        ]
      : []),
    ...group.channels.map((channel) => ({
      id: channel.id,
      label: <ChannelName name={channel.name} spaceId={space.id} />,
      searchText: channel.name ?? "",
      icon: (
        <IconSlot size={16} css={{ flexShrink: 0 }}>
          <ChannelEntityIcon channel={channel} />
        </IconSlot>
      ),
      groupKey: group.category?.id,
      groupLabel: group.category ? (
        <ChannelName name={group.category.name} spaceId={space.id} />
      ) : undefined
    }))
  ]);

interface RoleBlockLabels {
  unsafe: string;
  aboveYou: string;
}

const roleDisabledReason = (
  space: Space,
  role: Role,
  labels: RoleBlockLabels
) => {
  const me = space.members.me;
  const bypassesHierarchy =
    space.ownerId === me?.userId || !!me?.basePermissions.has("Administrator");
  if (!isRoleSafeForOnboarding(role)) return labels.unsafe;
  if (!bypassesHierarchy && role.position >= (me?.highestRole?.position ?? -1))
    return labels.aboveYou;
  return null;
};

export const onboardingRoleItems = (
  space: Space,
  labels: RoleBlockLabels
): ChipPickerItem[] =>
  space.roles.byHierarchy
    .filter((role) => !role.botUserId)
    .map((role) => ({
      id: role.id,
      label: (
        <RoleName
          name={role.name}
          spaceId={space.id}
          textColor={(role.color || "inherit") as ColorLike}
        />
      ),
      searchText: role.name ?? "",
      icon: (
        <Stack direction="row" alignItems="center" spacing={1}>
          <Box
            width={10}
            height={10}
            flexShrink={0}
            borderRadius={999}
            css={{
              background: role.color || "currentColor",
              opacity: role.color ? 1 : 0.4
            }}
          />
          <RoleIcon
            role={role}
            respectSetting={false}
            withTooltip={false}
            size="1.1em"
          />
        </Stack>
      ),
      disabledReason: roleDisabledReason(space, role, labels)
    }));
