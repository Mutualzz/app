import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { observer } from "mobx-react-lite";
import { type Channel } from "@stores/objects/Channel";
import { type Space } from "@stores/objects/Space";
import { useAppStore } from "@hooks/useStores";
import { useMutation } from "@tanstack/react-query";
import { useModal } from "@contexts/Modal.context";
import {
  buildOverwriteDraftMap,
  type ChannelAccessContext,
  createEmptyOverwriteDraft,
  getChannelAccess,
  getDirtyOverwriteKeys,
  getInheritedOverwriteState,
  getState,
  grantChannelAccess,
  hasOverwriteChanges,
  isOverwriteMapSynced,
  makeKey,
  overwriteKey,
  parseKey,
  rebaseOverwriteDrafts,
  revokeChannelAccess,
  serializeOverwriteDraftMap,
  setChannelPrivate,
  setOverwriteDraft,
  toggleOverwriteState,
  type OverwriteDraft,
  type OverwriteState
} from "@mutualzz/client";
import { type PermissionFlag } from "@mutualzz/bitfield";
import {
  filterPermissionGroups,
  type PermissionGroupDef
} from "@mutualzz/client";
import { scrollToPermissionCategory } from "@components/Permissions/permissionEditor.utils";
import { channelPermissionGroups } from "@mutualzz/i18n";
import { type APIChannel, ChannelType } from "@mutualzz/types";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Box, IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { Paper } from "@components/Paper";
import { ChannelAccessCard } from "@components/ChannelSettings/ChannelAccessCard";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import {
  SettingsActionRow,
  SettingsSection
} from "@components/UserSettings/SettingsField";
import { IconButton } from "@components/IconButton";
import { PermissionStateButton } from "@components/Permissions/PermissionStateButton";
import {
  ROLE_MEMBER_PICKER_ID,
  RoleMemberPicker
} from "@components/Permissions/RoleMemberPicker";
import { PermissionEditorControls } from "@components/Permissions/PermissionEditorControls";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  CaretDownIcon,
  CaretRightIcon,
  PlusIcon,
  ShieldIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";

interface Props {
  space: Space;
  channel: Channel;
}

type DraftMap = Map<string, OverwriteDraft>;

const CHANNEL_TYPE_KIND: Record<
  | ChannelType.Text
  | ChannelType.Voice
  | ChannelType.Category
  | ChannelType.Forum,
  "text" | "voice" | "category"
> = {
  [ChannelType.Text]: "text",
  [ChannelType.Forum]: "text",
  [ChannelType.Voice]: "voice",
  [ChannelType.Category]: "category"
};

const PermissionRow = ({
  flag,
  label,
  description,
  draft,
  inherited,
  onChange
}: {
  flag: PermissionFlag;
  label: string;
  description?: ReactNode;
  draft: OverwriteDraft;
  inherited: OverwriteState;
  onChange: (next: OverwriteDraft) => void;
}) => {
  const { t } = useTranslation("space");
  const current = getState(draft, flag);

  const toggle = (next: OverwriteState) => {
    onChange(toggleOverwriteState(draft, flag, next));
  };

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={2}
    >
      <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
        <Typography level="body-md" fontWeight="bold">
          {label}
        </Typography>
        {description && (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        )}
        {current === "neutral" && inherited !== "neutral" && (
          <Typography
            level="body-xs"
            color={inherited === "allow" ? "success" : "danger"}
          >
            {t(
              inherited === "allow"
                ? "channels.permissions.inheritedAllow"
                : "channels.permissions.inheritedDeny"
            )}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <PermissionStateButton
          state="allow"
          active={current === "allow"}
          onClick={() => toggle("allow")}
        />
        <PermissionStateButton
          state="neutral"
          active={current === "neutral"}
          onClick={() => toggle("neutral")}
        />
        <PermissionStateButton
          state="deny"
          active={current === "deny"}
          onClick={() => toggle("deny")}
        />
      </Stack>
    </Stack>
  );
};

interface TargetEntry {
  key: string;
  id: string;
  kind: "role" | "member";
  label: string;
  color?: string;
  spaceId?: string;
  user?: any;
}

const TargetItem = ({
  entry,
  selected,
  dirty,
  onClick,
  onRemove
}: {
  entry: TargetEntry;
  selected: boolean;
  dirty: boolean;
  onClick: () => void;
  onRemove?: () => void;
}) => {
  const { theme } = useTheme();

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      px={1.5}
      py={1.25}
      borderRadius={6}
      css={{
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
      onClick={onClick}
      justifyContent="space-between"
    >
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        flex={1}
        minWidth={0}
      >
        {entry.kind === "role" ? (
          <ShieldIcon weight="fill" size={13} color={entry.color} />
        ) : (
          <UserAvatar user={entry.user} size={16} disableContextMenu />
        )}
        <Typography
          level="body-sm"
          css={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
        >
          {entry.kind === "role" ? (
            <RoleName name={entry.label} spaceId={entry.spaceId} />
          ) : (
            entry.label
          )}
        </Typography>
        {dirty && (
          <Box
            css={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: theme.colors.warning,
              flexShrink: 0
            }}
          />
        )}
      </Stack>
      {onRemove && (
        <IconButton
          size="sm"
          variant="plain"
          color="danger"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          css={{ flexShrink: 0 }}
        >
          <TrashIcon size={12} weight="fill" />
        </IconButton>
      )}
    </Stack>
  );
};

const TARGET_LIST_WIDTH = 190;
const CONTROLS_HEIGHT = 80;

export const ChannelPermissionsSettings = observer(
  ({ space, channel }: Props) => {
    const app = useAppStore();
    const { openModal } = useModal();
    const { t } = useTranslation("space");

    const buildDrafts = (): DraftMap =>
      buildOverwriteDraftMap(channel.overwrites);

    const [drafts, setDrafts] = useState<DraftMap>(buildDrafts);
    const [bases, setBases] = useState<DraftMap>(buildDrafts);
    const everyoneKey = makeKey(space.id, "role");
    const [selectedKey, setSelectedKey] = useState(everyoneKey);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const overwriteFingerprint = useMemo(
      () =>
        channel.overwrites
          .map(
            (ow) =>
              `${overwriteKey(ow)}:${ow.allow.bits}:${ow.deny.bits}:${ow.updatedAt.getTime()}`
          )
          .join("|"),
      [channel.overwrites]
    );

    useEffect(() => {
      const synced = buildDrafts();

      setBases(synced);
      setDrafts((previous) => rebaseOverwriteDrafts(previous, bases, synced));
    }, [overwriteFingerprint, channel.id]);

    const dirtyKeys = getDirtyOverwriteKeys(drafts, bases);

    const category =
      channel.type === ChannelType.Category ? null : channel.parent;
    const accessContext: ChannelAccessContext = channel.accessContext ?? {
      spaceId: space.id,
      roles: [],
      parentDrafts: null
    };
    const categoryName = markdownToPlainText(category?.name ?? "");
    const access = getChannelAccess(drafts, accessContext);
    const isSynced = isOverwriteMapSynced(drafts);

    const { mutate: saveOverwrites, isPending: saving } = useMutation({
      mutationKey: ["save-channel-overwrites", channel.id],
      mutationFn: () =>
        app.rest.put<APIChannel>(
          `/channels/${channel.id}/permissions`,
          serializeOverwriteDraftMap(drafts)
        ),
      onSuccess: (data) => {
        space.updateChannel(data);
        space.members.me?.invalidateChannelPermCache();
      },
      onError: (error) =>
        toast.error(error.message || t("profile.genericError"))
    });

    const updateDraft = (key: string, next: OverwriteDraft) => {
      setDrafts((previous) => setOverwriteDraft(previous, key, next, space.id));
    };

    const addOverwrite = (id: string, kind: "role" | "member") => {
      const key = makeKey(id, kind);
      if (!drafts.has(key)) updateDraft(key, createEmptyOverwriteDraft());
      setSelectedKey(key);
    };

    const removeOverwrite = (key: string) => {
      setDrafts((previous) => {
        const next = new Map(previous);
        next.delete(key);
        return next;
      });
    };

    const changePrivate = (isPrivate: boolean) => {
      const next = setChannelPrivate(drafts, isPrivate, accessContext);
      const me = space.members.me;
      if (!isPrivate || !me) {
        setDrafts(next);
        return;
      }

      const isAlwaysAllowed =
        me.userId === space.ownerId || me.hasPermission("Administrator");
      const keepsAccess = getChannelAccess(next, accessContext).entries.some(
        ({ id, kind }) =>
          kind === "member" ? id === me.userId : me.memberRoleIds.includes(id)
      );
      setDrafts(
        isAlwaysAllowed || keepsAccess
          ? next
          : grantChannelAccess(next, makeKey(me.userId, "member"))
      );
    };

    const openAccessPicker = () =>
      openModal(
        ROLE_MEMBER_PICKER_ID,
        <RoleMemberPicker
          title={t("channels.permissions.addTargets")}
          space={space}
          existing={
            new Set([
              everyoneKey,
              makeKey(space.ownerId, "member"),
              ...access.entries.map((entry) => entry.key)
            ])
          }
          onAdd={(id, kind) =>
            setDrafts((previous) =>
              grantChannelAccess(previous, makeKey(id, kind))
            )
          }
        />
      );

    useSettingsDraft({
      dirty: hasOverwriteChanges(drafts, bases),
      saving,
      onSave: saveOverwrites,
      onReset: () => setDrafts(new Map(bases))
    });

    const targetEntries: TargetEntry[] = [
      everyoneKey,
      ...[...drafts.keys()].filter((key) => key !== everyoneKey)
    ].map((key) => {
      const { id, kind } = parseKey(key);
      if (kind === "role") {
        const role = space.roles.get(id);
        return {
          key,
          id,
          kind,
          label: role?.name ?? id,
          color: role?.color,
          spaceId: space.id
        };
      }
      const member = space.members.get(id);
      return {
        key,
        id,
        kind,
        label: member?.displayName ?? id,
        user: member?.user
      };
    });

    const permissionsRootRef = useRef<HTMLDivElement>(null);
    const [permissionSearch, setPermissionSearch] = useState("");

    const kind =
      CHANNEL_TYPE_KIND[
        channel.type as
          | ChannelType.Text
          | ChannelType.Forum
          | ChannelType.Voice
          | ChannelType.Category
      ];

    const permissionGroups: PermissionGroupDef<PermissionFlag>[] =
      channelPermissionGroups
        .filter((group) => kind && group.channelTypes.includes(kind))
        .map((group) => ({
          id: group.id,
          title: t(group.titleKey),
          items: group.items.map((item) => ({
            flag: item.flag as PermissionFlag,
            label: t(item.labelKey),
            description: t(item.descriptionKey)
          }))
        }));

    const permissionCategories = permissionGroups.map((group) => ({
      id: group.id,
      title: group.title
    }));
    const visiblePermissionGroups = filterPermissionGroups(
      permissionGroups,
      permissionSearch
    );

    const handlePermissionCategoryJump = (categoryId: string) => {
      setPermissionSearch("");
      setTimeout(() => {
        scrollToPermissionCategory(permissionsRootRef.current, categoryId);
      }, 0);
    };

    useEffect(() => {
      setPermissionSearch("");
    }, [selectedKey]);

    const existingKeys = new Set([everyoneKey, ...drafts.keys()]);
    const activeKey = existingKeys.has(selectedKey) ? selectedKey : everyoneKey;
    const activeDraft = drafts.get(activeKey) ?? createEmptyOverwriteDraft();
    const activeEntry = targetEntries.find((entry) => entry.key === activeKey);

    return (
      <Stack direction="column" spacing={3} pt={1}>
        {category && (
          <SettingsCard>
            {isSynced ? (
              <Stack direction="column" spacing={0.5}>
                <Typography level="body-md" fontWeight="bold">
                  {t("channels.permissions.synced", { category: categoryName })}
                </Typography>
                <Typography level="body-sm" textColor="muted">
                  {t("channels.permissions.syncedHint")}
                </Typography>
              </Stack>
            ) : (
              <SettingsActionRow
                title={t("channels.permissions.notSynced", {
                  category: categoryName
                })}
                description={t("channels.permissions.notSyncedHint")}
                actionLabel={t("channels.permissions.sync")}
                actionColor="primary"
                actionDisabled={saving}
                onClick={() => setDrafts(new Map())}
              />
            )}
          </SettingsCard>
        )}

        <ChannelAccessCard
          space={space}
          channel={channel}
          access={access}
          disabled={saving}
          onPrivateChange={changePrivate}
          onAdd={openAccessPicker}
          onRemove={(key) =>
            setDrafts((previous) =>
              revokeChannelAccess(previous, key, accessContext)
            )
          }
        />

        <button
          type="button"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced(!showAdvanced)}
          css={{
            alignSelf: "flex-start",
            padding: 0,
            background: "none",
            border: "none",
            color: "inherit",
            cursor: "pointer"
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography level="title-sm" fontWeight={700}>
              {t("channels.permissions.advanced")}
            </Typography>
            <IconSlot size={14}>
              {showAdvanced ? (
                <CaretDownIcon weight="bold" />
              ) : (
                <CaretRightIcon weight="bold" />
              )}
            </IconSlot>
          </Stack>
        </button>

        {showAdvanced && (
          <Stack direction="row" alignItems="flex-start" spacing={3}>
            <Stack
              direction="column"
              flexShrink={0}
              spacing={2}
              width={TARGET_LIST_WIDTH}
              css={{ position: "sticky", top: 0 }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                px={0.5}
              >
                <Typography level="body-xs" textColor="muted">
                  {t("channels.overwrites")}
                </Typography>
                <Tooltip content={t("channels.permissions.addOverwrite")}>
                  <IconButton
                    size="sm"
                    variant="plain"
                    aria-label={t("channels.permissions.addOverwrite")}
                    onClick={() =>
                      openModal(
                        ROLE_MEMBER_PICKER_ID,
                        <RoleMemberPicker
                          title={t("channels.permissions.addOverwrite")}
                          space={space}
                          existing={existingKeys}
                          onAdd={addOverwrite}
                        />
                      )
                    }
                  >
                    <PlusIcon size={13} />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Stack direction="column" spacing={0.5}>
                {targetEntries.map((entry) => (
                  <TargetItem
                    key={entry.key}
                    entry={entry}
                    selected={activeKey === entry.key}
                    dirty={dirtyKeys.has(entry.key)}
                    onClick={() => setSelectedKey(entry.key)}
                    onRemove={
                      entry.key === everyoneKey
                        ? undefined
                        : () => removeOverwrite(entry.key)
                    }
                  />
                ))}
              </Stack>
            </Stack>

            <Stack
              ref={permissionsRootRef}
              direction="column"
              spacing={2.5}
              flex={1}
              minWidth={0}
            >
              <Stack direction="row" alignItems="center" spacing={1.5}>
                {activeEntry?.kind === "role" ? (
                  <IconSlot size={16}>
                    <ShieldIcon weight="fill" color={activeEntry.color} />
                  </IconSlot>
                ) : (
                  <UserAvatar
                    user={activeEntry?.user}
                    size={20}
                    disableContextMenu
                  />
                )}
                <Typography level="title-sm" fontWeight={700}>
                  {activeEntry?.kind === "role" ? (
                    <RoleName
                      name={activeEntry.label}
                      spaceId={activeEntry.spaceId}
                    />
                  ) : (
                    activeEntry?.label
                  )}
                </Typography>
              </Stack>

              <Paper
                variant="elevation"
                elevation={app.settings?.preferEmbossed ? 5 : 3}
                direction="row"
                alignItems="center"
                borderRadius={12}
                py={2}
                px={3}
                css={{ position: "sticky", top: 0, zIndex: 2 }}
              >
                <PermissionEditorControls
                  search={permissionSearch}
                  onSearchChange={setPermissionSearch}
                  categories={permissionCategories}
                  onCategoryJump={handlePermissionCategoryJump}
                />
              </Paper>

              {visiblePermissionGroups.length === 0 ? (
                <Typography textColor="muted" textAlign="center" py={4}>
                  {t("roles.permissions.emptySearch")}
                </Typography>
              ) : (
                visiblePermissionGroups.map((group) => (
                  <div
                    key={group.id}
                    data-permission-category={group.id}
                    css={{ scrollMarginTop: CONTROLS_HEIGHT }}
                  >
                    <SettingsSection title={group.title}>
                      {group.items.map((item) => (
                        <PermissionRow
                          key={item.flag}
                          {...item}
                          draft={activeDraft}
                          inherited={getInheritedOverwriteState(
                            accessContext.parentDrafts,
                            activeKey,
                            item.flag
                          )}
                          onChange={(next) => updateDraft(activeKey, next)}
                        />
                      ))}
                    </SettingsSection>
                  </div>
                ))
              )}
            </Stack>
          </Stack>
        )}
      </Stack>
    );
  }
);
