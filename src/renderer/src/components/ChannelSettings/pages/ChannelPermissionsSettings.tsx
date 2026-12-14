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
  getDirtyOverwriteKeys,
  getState,
  makeKey,
  overwriteDraftsEqual,
  overwriteKey,
  parseKey,
  serializeOverwriteDraft,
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
import {
  type JSX,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  Box,
  IconSlot,
  InputDefault,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { Paper } from "@components/Paper";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { IconButton } from "@components/IconButton";
import { PermissionEditorControls } from "@components/Permissions/PermissionEditorControls";
import {
  dynamicElevation,
  formatColor,
  mixTransparent,
  typographyColorVar
} from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  CheckIcon,
  MinusIcon,
  PlusIcon,
  ShieldIcon,
  TrashIcon,
  XIcon
} from "@phosphor-icons/react";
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

const StateBtn = ({
  state,
  active,
  onClick
}: {
  state: OverwriteState;
  active: boolean;
  onClick: () => void;
}) => {
  const { theme } = useTheme();

  const colorMap: Record<OverwriteState, string> = {
    allow: theme.colors.success,
    deny: theme.colors.danger,
    neutral: theme.typography.colors.muted
  };

  const iconMap: Record<OverwriteState, JSX.Element> = {
    allow: <CheckIcon weight="bold" size={13} />,
    deny: <XIcon weight="bold" size={13} />,
    neutral: <MinusIcon weight="bold" size={13} />
  };

  const stateColor = colorMap[state];

  return (
    <Stack
      onClick={onClick}
      alignItems="center"
      justifyContent="center"
      css={{
        width: 26,
        height: 26,
        borderRadius: 6,
        cursor: "pointer",
        border: `2px solid ${active ? stateColor : `${stateColor}44`}`,
        background: active ? `${stateColor}22` : "transparent",
        color: active ? stateColor : `${stateColor}66`,
        transition: "border 0.12s, background 0.12s, color 0.12s",
        "&:hover": {
          border: `2px solid ${stateColor}`,
          background: `${stateColor}22`,
          color: stateColor
        }
      }}
    >
      {iconMap[state]}
    </Stack>
  );
};

const PermissionRow = ({
  flag,
  label,
  description,
  draft,
  onChange
}: {
  flag: PermissionFlag;
  label: string;
  description?: ReactNode;
  draft: OverwriteDraft;
  onChange: (next: OverwriteDraft) => void;
}) => {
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
      </Stack>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <StateBtn
          state="allow"
          active={current === "allow"}
          onClick={() => toggle("allow")}
        />
        <StateBtn
          state="neutral"
          active={current === "neutral"}
          onClick={() => toggle("neutral")}
        />
        <StateBtn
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
  onRemove: () => void;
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
      <IconButton
        size="sm"
        variant="plain"
        color="danger"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        css={{ flexShrink: 0 }}
      >
        <TrashIcon size={12} weight="fill" />
      </IconButton>
    </Stack>
  );
};

const MEMBER_PICKER_PAGE_SIZE = 50;
const TARGET_LIST_WIDTH = 190;
const CONTROLS_HEIGHT = 80;
const panelDivider = `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`;

const AddOverwritePicker = observer(
  ({
    space,
    existing,
    onAdd
  }: {
    space: Space;
    existing: Set<string>;
    onAdd: (id: string, kind: "role" | "member") => void;
  }) => {
    const { theme } = useTheme();
    const { closeModal } = useModal();
    const { t } = useTranslation("space");
    const [search, setSearch] = useState("");
    const q = search.toLowerCase();

    useEffect(() => {
      space.members.requestSome(MEMBER_PICKER_PAGE_SIZE);
    }, [space]);

    useEffect(() => {
      space.members.search(search);
    }, [space, search]);

    const roles = space.roles.sorted.filter(
      (role) =>
        !existing.has(`r:${role.id}`) &&
        (q === "" || markdownToPlainText(role.name).toLowerCase().includes(q))
    );

    const members = space.members.all.filter(
      (m) =>
        !existing.has(`u:${m.id}`) &&
        (q === "" ||
          m.displayName.toLowerCase().includes(q) ||
          m.user?.username.toLowerCase().includes(q))
    );

    const handleAdd = (id: string, kind: "role" | "member") => {
      onAdd(id, kind);
      closeModal("add-channel-overwrite");
    };

    return (
      <Paper
        direction="column"
        elevation={5}
        width="28vw"
        maxWidth={380}
        borderRadius={10}
        spacing={2.5}
        p={4}
      >
        <Stack direction="column" spacing={0.5}>
          <Typography level="h5">
            {t("channels.permissions.addOverwrite")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t("channels.permissions.selectTargetHint")}
          </Typography>
        </Stack>

        <InputDefault
          placeholder={t("channels.searchTargets")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
          type="text"
        />

        <Stack
          direction="column"
          spacing={0.75}
          css={{ maxHeight: 320, overflowY: "auto" }}
        >
          {roles.length > 0 && (
            <>
              <Typography level="body-xs" textColor="muted" px={1}>
                {t("channels.permissions.roles")}
              </Typography>
              {roles.map((role) => (
                <Stack
                  key={role.id}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  px={1.5}
                  py={1.25}
                  borderRadius={6}
                  css={{
                    cursor: "pointer",
                    "&:hover": {
                      background: formatColor(
                        dynamicElevation(theme.colors.surface, 5),
                        { alpha: 60, format: "hexa" }
                      )
                    }
                  }}
                  onClick={() => handleAdd(role.id, "role")}
                >
                  <ShieldIcon weight="fill" size={13} color={role.color} />
                  <Typography level="body-sm">
                    <RoleName name={role.name} spaceId={space.id} />
                  </Typography>
                </Stack>
              ))}
            </>
          )}

          {members.length > 0 && (
            <>
              <Typography
                level="body-xs"
                textColor="muted"
                px={1}
                mt={roles.length ? 1 : 0}
              >
                {t("channels.permissions.members")}
              </Typography>
              {members.map((member) => (
                <Stack
                  key={member.id}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  px={1.5}
                  py={1.25}
                  borderRadius={6}
                  css={{
                    cursor: "pointer",
                    "&:hover": {
                      background: formatColor(
                        dynamicElevation(theme.colors.surface, 5),
                        { alpha: 60, format: "hexa" }
                      )
                    }
                  }}
                  onClick={() => handleAdd(member.id, "member")}
                >
                  <UserAvatar user={member.user} size={18} disableContextMenu />
                  <Typography level="body-sm">{member.displayName}</Typography>
                  <Typography level="body-xs" textColor="muted">
                    {member.user?.username}
                  </Typography>
                </Stack>
              ))}
            </>
          )}

          {roles.length === 0 && members.length === 0 && (
            <Typography
              level="body-sm"
              textColor="muted"
              textAlign="center"
              py={2}
            >
              {t("channels.permissions.noResults")}
            </Typography>
          )}
        </Stack>
      </Paper>
    );
  }
);

export const ChannelPermissionsSettings = observer(
  ({ space, channel }: Props) => {
    const app = useAppStore();
    const { openModal } = useModal();
    const { t } = useTranslation("space");

    const buildDrafts = (): DraftMap =>
      buildOverwriteDraftMap(channel.overwrites);

    const [drafts, setDrafts] = useState<DraftMap>(buildDrafts);
    const [bases, setBases] = useState<DraftMap>(buildDrafts);
    const [selectedKey, setSelectedKey] = useState<string | null>(() => {
      const first = channel.overwrites[0];
      return first ? overwriteKey(first) : null;
    });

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
      setBases((prevBases) => {
        const synced = buildDrafts();

        setDrafts((prevDrafts) => {
          const next = new Map(synced);

          for (const [key, draft] of prevDrafts.entries()) {
            const oldBase = prevBases.get(key);
            if (oldBase && !overwriteDraftsEqual(draft, oldBase)) {
              next.set(key, draft);
            } else if (!oldBase && !synced.has(key)) {
              next.set(key, draft);
            }
          }

          return next;
        });

        return synced;
      });

      setSelectedKey((prev) => {
        if (prev && (drafts.has(prev) || buildDrafts().has(prev))) return prev;
        const first = channel.overwrites[0];
        return first ? overwriteKey(first) : null;
      });
    }, [overwriteFingerprint, channel.id]);

    const dirtyKeys = getDirtyOverwriteKeys(drafts, bases);

    const { mutate: saveOverwrites, isPending: saving } = useMutation({
      mutationKey: ["save-channel-overwrites", channel.id],
      mutationFn: async () => {
        for (const key of dirtyKeys) {
          const draft = drafts.get(key);
          if (!draft) continue;

          const { id, kind } = parseKey(key);
          const data = await app.rest.put<APIChannel>(
            `/channels/${channel.id}/permissions/${id}?type=${kind}`,
            serializeOverwriteDraft(draft)
          );

          space.updateChannel(data);
          setBases((previous) => new Map(previous).set(key, { ...draft }));
        }
      },
      onSettled: () => space.members.me?.invalidateChannelPermCache?.(),
      onError: (error) =>
        toast.error(error.message || t("profile.genericError"))
    });

    const { mutate: deleteOverwrite } = useMutation({
      mutationKey: ["delete-channel-overwrite", channel.id],
      mutationFn: async (key: string) => {
        // If this key was never saved to the DB, don't hit the API
        if (!bases.has(key)) return null;

        const { id, kind } = parseKey(key);
        return app.rest.delete<APIChannel>(
          `/channels/${channel.id}/permissions/${id}?type=${kind}`
        );
      },
      onSuccess: (data, key) => {
        if (data) {
          space.updateChannel(data);
        }

        setDrafts((prev) => {
          const next = new Map(prev);
          next.delete(key);
          return next;
        });
        setBases((prev) => {
          const next = new Map(prev);
          next.delete(key);
          return next;
        });

        if (selectedKey === key) {
          const remaining = [...drafts.keys()].filter((k) => k !== key);
          setSelectedKey(remaining[0] ?? null);
        }

        space.members.me?.invalidateChannelPermCache?.();
      }
    });

    const addOverwrite = (id: string, kind: "role" | "member") => {
      const key = makeKey(id, kind);
      setDrafts((prev) => {
        if (prev.has(key)) return prev;
        const next = new Map(prev);
        next.set(key, { allow: 0n, deny: 0n });
        return next;
      });
      setSelectedKey(key);
    };

    const updateDraft = (key: string, next: OverwriteDraft) => {
      setDrafts((prev) => new Map(prev).set(key, next));
    };

    const resetOverwrites = () => {
      setDrafts(new Map(bases));
      setSelectedKey((previous) =>
        previous && bases.has(previous)
          ? previous
          : ([...bases.keys()].at(0) ?? null)
      );
    };

    useSettingsDraft({
      dirty: dirtyKeys.size > 0,
      saving,
      onSave: saveOverwrites,
      onReset: resetOverwrites
    });

    const targetEntries: TargetEntry[] = [...drafts.keys()].map((key) => {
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

    const existingKeys = new Set(drafts.keys());
    const selectedDraft = selectedKey ? drafts.get(selectedKey) : null;
    const selectedEntry = selectedKey
      ? targetEntries.find((entry) => entry.key === selectedKey)
      : null;

    return (
      <Stack
        direction="row"
        flex={1}
        minWidth={0}
        height="100%"
        minHeight={0}
        css={{ borderTop: panelDivider }}
      >
        <Stack
          direction="column"
          flexShrink={0}
          spacing={2}
          width={TARGET_LIST_WIDTH}
          py={2.5}
          px={2}
          css={{ borderRight: panelDivider, overflowY: "auto" }}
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
            <IconButton
              size="sm"
              variant="plain"
              onClick={() =>
                openModal(
                  "add-channel-overwrite",
                  <AddOverwritePicker
                    space={space}
                    existing={existingKeys}
                    onAdd={(id, kind) => {
                      addOverwrite(id, kind);
                    }}
                  />
                )
              }
            >
              <PlusIcon size={13} />
            </IconButton>
          </Stack>

          <Stack direction="column" spacing={0.5}>
            {targetEntries.length === 0 && (
              <Typography
                level="body-xs"
                textColor="muted"
                textAlign="center"
                py={2}
              >
                {t("channels.permissions.noOverwritesYet")}
              </Typography>
            )}
            {targetEntries.map((entry) => (
              <TargetItem
                key={entry.key}
                entry={entry}
                selected={selectedKey === entry.key}
                dirty={dirtyKeys.has(entry.key)}
                onClick={() => setSelectedKey(entry.key)}
                onRemove={() => deleteOverwrite(entry.key)}
              />
            ))}
          </Stack>
        </Stack>

        <Stack
          direction="column"
          spacing={2.5}
          px={4}
          py={2.5}
          flex={1}
          minWidth={0}
          minHeight={0}
          overflow="auto"
        >
          {!selectedKey || !selectedDraft ? (
            <Stack
              flex={1}
              alignItems="center"
              justifyContent="center"
              direction="column"
              spacing={2}
            >
              <IconSlot size={40}>
                <ShieldIcon weight="thin" />
              </IconSlot>
              <Typography textColor="muted" textAlign="center" level="body-sm">
                {t("channels.permissions.selectTargetHintLeft")}
              </Typography>
            </Stack>
          ) : (
            <Stack
              ref={permissionsRootRef}
              direction="column"
              spacing={2.5}
              flex={1}
            >
              <Stack direction="row" alignItems="center" spacing={1.5}>
                {selectedEntry?.kind === "role" ? (
                  <IconSlot size={16}>
                    <ShieldIcon weight="fill" color={selectedEntry.color} />
                  </IconSlot>
                ) : (
                  <UserAvatar
                    user={selectedEntry?.user}
                    size={20}
                    disableContextMenu
                  />
                )}
                <Typography level="title-sm" fontWeight={700}>
                  {selectedEntry?.kind === "role" ? (
                    <RoleName
                      name={selectedEntry.label}
                      spaceId={selectedEntry.spaceId}
                    />
                  ) : (
                    selectedEntry?.label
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
                          draft={selectedDraft}
                          onChange={(next) => updateDraft(selectedKey, next)}
                        />
                      ))}
                    </SettingsSection>
                  </div>
                ))
              )}
            </Stack>
          )}
        </Stack>
      </Stack>
    );
  }
);
