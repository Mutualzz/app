import { isSafetyFilterError } from "@utils/safetyFilter";
import type { ColorLike } from "@mutualzz/ui-core";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { RoleName } from "@components/Role/RoleName";
import { IconButton } from "@components/IconButton";
import { RoleActionConfirm } from "@components/Modals/RoleActionConfirm";
import { useSettings } from "@components/Settings/Settings.context";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { SettingsTabs } from "@components/Settings/SettingsTabs";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import { normalizeJSON } from "@mutualzz/client";
import type { APIRole } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import {
  ArrowLeftIcon,
  LockIcon,
  RobotIcon,
  ShieldIcon,
  TrashIcon,
  UsersFourIcon
} from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  pickEditable,
  type RoleEditable,
  toRoleUpdateBody
} from "./roleEditable";
import type { RoleIconChange } from "./RoleIconPicker";
import { SpaceRoleEditDisplay } from "./SpaceRoleEditDisplay";
import { SpaceRoleEditManageMembers } from "./SpaceRoleEditManageMembers";
import { SpaceRoleEditPermissions } from "./SpaceRoleEditPermissions";

interface Props {
  space: Space;
  role: Role;
  canEdit: boolean;
  memberCount?: number;
  onOpenRole: (roleId: string | null) => void;
}

type RoleTab = "display" | "permissions" | "members";

export const SpaceRoleEdit = observer(
  ({ space, role, canEdit, memberCount, onOpenRole }: Props) => {
    const { t } = useTranslation("space");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { openModal } = useModal();
    const { leave } = useSettings();
    const isEveryone = role.id === space.id;
    const [tab, setTab] = useState<RoleTab>(
      isEveryone ? "permissions" : "display"
    );

    const { draft, dirty, reset, setDraft, diff, commitBase, draftRef } =
      useDraft<RoleEditable>(() => pickEditable(role), [role.id]);
    const [iconChange, setIconChange] = useState<RoleIconChange | null>(null);

    useEffect(() => {
      setIconChange(null);
    }, [role.id]);

    useEffect(() => {
      if (!iconChange || iconChange.type !== "upload") return;
      const previewUrl = iconChange.previewUrl;
      return () => URL.revokeObjectURL(previewUrl);
    }, [iconChange]);

    const saveIcon = (change: RoleIconChange) => {
      const iconPath = `/spaces/${space.id}/roles/${role.id}/icon`;

      if (change.type === "remove") return app.rest.delete<APIRole>(iconPath);

      if (change.type === "upload") {
        const formData = new FormData();
        formData.append("icon", change.file);
        return app.rest.putFormData<APIRole>(iconPath, formData);
      }

      if (change.type === "unicode")
        return app.rest.put<APIRole>(iconPath, { unicodeEmoji: change.emoji });

      return app.rest.put<APIRole>(iconPath, { emojiId: change.emojiId });
    };

    const { mutate: updateRole, isPending: updatingRole } = useMutation({
      mutationKey: ["update-role", role.id],
      mutationFn: async () => {
        const changes = diff();
        if (Object.keys(changes).length > 0) {
          const updated = await app.rest.patch<APIRole>(
            `/spaces/${space.id}/roles/${role.id}`,
            normalizeJSON(toRoleUpdateBody(changes, draftRef.current))
          );
          space.roles.update(updated);
        }

        if (iconChange) space.roles.update(await saveIcon(iconChange));
      },
      onSuccess: () => {
        commitBase(pickEditable(role));
        setIconChange(null);
      },
      onError: (error) => {
        if (isSafetyFilterError(error)) return;
        toast.error(t("roles.saveFailed"));
      }
    });

    useSettingsDraft({
      dirty: dirty || iconChange !== null,
      saving: updatingRole,
      canSave: draft.name.trim() !== "",
      onSave: updateRole,
      onReset: () => {
        reset();
        setIconChange(null);
      }
    });

    const change = (changes: Partial<RoleEditable>) =>
      setDraft((previous) => ({ ...previous, ...changes }));

    const switchableRoles = [
      ...space.roles.byHierarchy,
      ...(space.roles.everyone ? [space.roles.everyone] : [])
    ];

    const membersLabel = t("roles.tabs.members");
    const tabs: { id: RoleTab; label: string }[] = [
      { id: "display", label: t("roles.tabs.display") },
      { id: "permissions", label: t("roles.tabs.permissions") },
      {
        id: "members",
        label:
          memberCount === undefined
            ? membersLabel
            : `${membersLabel} (${memberCount})`
      }
    ];

    return (
      <Stack direction="column" spacing={4}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Tooltip content={tCommon("back")} placement="top">
            <IconButton
              size="sm"
              aria-label={tCommon("back")}
              onClick={() => leave(() => onOpenRole(null))}
            >
              <ArrowLeftIcon weight="bold" />
            </IconButton>
          </Tooltip>
          <Stack width={260} minWidth={0}>
            <Select
              color="neutral"
              variant="soft"
              value={role.id}
              onValueChange={(value) => {
                if (typeof value !== "string" || value === role.id) return;
                leave(() => onOpenRole(value));
              }}
            >
              {switchableRoles.map((option) => (
                <Option key={option.id} value={option.id}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={2}
                    minWidth={0}
                  >
                    {option.id === space.id ? (
                      <UsersFourIcon weight="fill" css={{ flexShrink: 0 }} />
                    ) : (
                      <ShieldIcon
                        weight="fill"
                        color={option.color}
                        css={{ flexShrink: 0 }}
                      />
                    )}
                    <span
                      css={{
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {option.id === space.id ? (
                        t("roles.defaultPermissions")
                      ) : (
                        <RoleName
                          name={option.name}
                          spaceId={space.id}
                          textColor={option.color as ColorLike}
                        />
                      )}
                    </span>
                  </Stack>
                </Option>
              ))}
            </Select>
          </Stack>
          <Stack flex={1} />
          {canEdit && !isEveryone && !role.botUserId && (
            <Tooltip content={t("actions.deleteRole")} placement="top">
              <IconButton
                size="sm"
                color="danger"
                aria-label={t("actions.deleteRole")}
                onClick={() =>
                  openModal("delete-role", <RoleActionConfirm role={role} />)
                }
              >
                <TrashIcon weight="fill" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {!canEdit && (
          <SettingsCard direction="row" alignItems="center" spacing={2}>
            <LockIcon weight="fill" size={16} css={{ flexShrink: 0 }} />
            <Typography level="body-sm" textColor="muted">
              {t("roles.hierarchy.cantEditRole")}
            </Typography>
          </SettingsCard>
        )}

        {role.botUserId && (
          <SettingsCard direction="row" alignItems="center" spacing={2}>
            <RobotIcon weight="fill" size={16} css={{ flexShrink: 0 }} />
            <Typography level="body-sm" textColor="muted">
              {t("roles.botRole")}
            </Typography>
          </SettingsCard>
        )}

        {!isEveryone && (
          <SettingsTabs
            label={markdownToPlainText(role.name)}
            tabs={tabs}
            current={tab}
            onChange={setTab}
          />
        )}

        {tab === "display" && (
          <SpaceRoleEditDisplay
            role={role}
            changes={draft}
            iconChange={iconChange}
            disabled={!canEdit}
            onChange={change}
            onIconChange={setIconChange}
          />
        )}
        {tab === "permissions" && (
          <SpaceRoleEditPermissions
            changes={draft}
            disabled={!canEdit}
            onChange={change}
          />
        )}
        {tab === "members" && (
          <SpaceRoleEditManageMembers
            space={space}
            role={role}
            canEdit={canEdit && !role.botUserId}
          />
        )}
      </Stack>
    );
  }
);
