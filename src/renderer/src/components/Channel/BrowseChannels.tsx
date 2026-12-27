import { SettingsTabs } from "@components/Settings/SettingsTabs";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { ChannelsAndRolesCustomize } from "./ChannelsAndRolesCustomize";
import { SpacePageShell } from "./SpacePageShell";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Checkbox, IconSlot, Stack, Typography } from "@mutualzz/ui-web";
import { ListMagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface ChannelGroup {
  category: Channel | null;
  channels: Channel[];
}

const byPosition = (first: Channel, second: Channel) =>
  (first.position ?? 0) - (second.position ?? 0);

const groupChannels = (space: Space): ChannelGroup[] => {
  const me = space.members.me;
  if (!me) return [];

  const listed = space.channels.filter(
    (channel) =>
      !channel.isThread &&
      channel.type !== ChannelType.Category &&
      me.canViewChannel(channel)
  );
  const uncategorized = listed
    .filter((channel) => !channel.parentId)
    .sort(byPosition);
  const categories = space.channels
    .filter((channel) => channel.type === ChannelType.Category)
    .sort(byPosition);

  const groups: ChannelGroup[] = [];
  if (uncategorized.length > 0)
    groups.push({ category: null, channels: uncategorized });
  for (const category of categories) {
    const channels = listed
      .filter((channel) => channel.parentId === category.id)
      .sort(byPosition);
    if (channels.length === 0 && !me.canViewChannel(category)) continue;
    groups.push({ category, channels });
  }
  return groups;
};

const BrowseChannelRow = observer(
  ({
    space,
    channel,
    showAll
  }: {
    space: Space;
    channel: Channel;
    showAll: boolean;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const navigate = useNavigate();
    const followed =
      showAll || app.channelFollows.isFollowed(space.id, channel);

    const toggle = () =>
      app.channelFollows
        .setFollowed(space.id, channel, !followed)
        .catch(() => toast.error(t("browseChannels.saveFailed")));

    return (
      <Stack direction="row" alignItems="center" spacing={2}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={2}
          flex={1}
          minWidth={0}
          role="button"
          tabIndex={0}
          css={{ cursor: "pointer" }}
          onClick={() =>
            navigate({
              to: "/spaces/$spaceId/$channelId",
              params: { spaceId: space.id, channelId: channel.id }
            })
          }
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== "Enter") return;
            navigate({
              to: "/spaces/$spaceId/$channelId",
              params: { spaceId: space.id, channelId: channel.id }
            });
          }}
        >
          <IconSlot size={20} css={{ flexShrink: 0 }}>
            <ChannelEntityIcon channel={channel} />
          </IconSlot>
          <Stack direction="column" minWidth={0}>
            <Typography
              level="body-md"
              fontWeight="bold"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              <MarkdownRenderer
                role="label"
                textColor="inherit"
                value={channel.name ?? ""}
                spaceId={space.id}
              />
            </Typography>
            {channel.topic ? (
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
            ) : null}
          </Stack>
        </Stack>
        <Checkbox
          aria-label={t("browseChannels.follow")}
          checked={followed}
          disabled={showAll}
          onChange={toggle}
        />
      </Stack>
    );
  }
);

const BrowseCategoryHeader = observer(
  ({
    space,
    group,
    showAll
  }: {
    space: Space;
    group: ChannelGroup;
    showAll: boolean;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const category = group.category;
    if (!category) return null;

    const followedChildren = group.channels.filter((channel) =>
      app.channelFollows.isFollowed(space.id, channel)
    ).length;
    const followed =
      showAll ||
      (group.channels.length > 0
        ? followedChildren === group.channels.length
        : app.channelFollows.isFollowed(space.id, category));
    const indeterminate = !showAll && followedChildren > 0 && !followed;

    const toggle = () =>
      app.channelFollows
        .setFollowed(space.id, category, !followed)
        .catch(() => toast.error(t("browseChannels.saveFailed")));

    return (
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography
          level="label-sm"
          fontWeight={700}
          textColor="secondary"
          textTransform="uppercase"
          flex={1}
          minWidth={0}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          <MarkdownRenderer
            role="label"
            textColor="inherit"
            value={category.name ?? ""}
            spaceId={space.id}
          />
        </Typography>
        <Checkbox
          label={t("browseChannels.followCategory")}
          checked={followed}
          indeterminate={indeterminate}
          disabled={showAll}
          onChange={toggle}
        />
      </Stack>
    );
  }
);

type ChannelsAndRolesTab = "customize" | "browse";

export const BrowseChannels = observer(({ space }: { space: Space }) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const showAll = !app.channelFollows.hidesUnfollowed(space.id);
  const groups = groupChannels(space);
  const { data: onboarding } = useSpaceOnboarding(space.id);
  const customizable = !!onboarding?.enabled && onboarding.prompts.length > 0;
  const [tab, setTab] = useState<ChannelsAndRolesTab>("customize");
  const currentTab = customizable ? tab : "browse";
  const channelCount = groups.reduce(
    (total, group) => total + group.channels.length,
    0
  );

  const setShowAll = (value: boolean) =>
    app.channelFollows
      .patch(space.id, { hideUnfollowed: !value })
      .catch(() => toast.error(t("browseChannels.saveFailed")));

  return (
    <SpacePageShell
      icon={<ListMagnifyingGlassIcon weight="bold" />}
      title={
        customizable ? t("channelsRoles.title") : t("browseChannels.title")
      }
    >
      {customizable && (
        <Stack width="100%" maxWidth="80rem" mx="auto" px={5} pt={5}>
          <SettingsTabs<ChannelsAndRolesTab>
            label={t("channelsRoles.title")}
            tabs={[
              { id: "customize", label: t("channelsRoles.customize") },
              {
                id: "browse",
                label: t("browseChannels.title"),
                badge: channelCount
              }
            ]}
            current={currentTab}
            onChange={setTab}
            variant="underline"
          />
        </Stack>
      )}
      {currentTab === "customize" && onboarding ? (
        <Stack width="100%" maxWidth="80rem" mx="auto" px={5} py={5}>
          <ChannelsAndRolesCustomize space={space} onboarding={onboarding} />
        </Stack>
      ) : (
        <Stack
          direction="column"
          spacing={5}
          width="100%"
          maxWidth="46rem"
          mx="auto"
          px={5}
          py={5}
        >
          <SettingsSection description={t("browseChannels.description")}>
            <SettingsToggleRow
              title={t("browseChannels.showAll")}
              description={t("browseChannels.showAllDescription")}
              checked={showAll}
              onChange={setShowAll}
            />
          </SettingsSection>
          {groups.map((group) => (
            <Stack
              key={group.category?.id ?? "uncategorized"}
              direction="column"
              spacing={2.5}
            >
              <BrowseCategoryHeader
                space={space}
                group={group}
                showAll={showAll}
              />
              {group.channels.length > 0 && (
                <SettingsSection>
                  {group.channels.map((channel) => (
                    <BrowseChannelRow
                      key={channel.id}
                      space={space}
                      channel={channel}
                      showAll={showAll}
                    />
                  ))}
                </SettingsSection>
              )}
            </Stack>
          ))}
        </Stack>
      )}
    </SpacePageShell>
  );
});
