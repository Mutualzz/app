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
  ShieldIcon,
  TrashIcon,
  UsersFourIcon
} from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { pickEditable, type RoleEditable } from "./roleEditable";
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

    const { draft, dirty, reset, setDraft, diff, commitBase } =
      useDraft<RoleEditable>(() => pickEditable(role), [role.id]);

    const { mutate: updateRole, isPending: updatingRole } = useMutation({
      mutationKey: ["update-role", role.id],
      mutationFn: async () =>
        app.rest.patch<APIRole>(
          `/spaces/${space.id}/roles/${role.id}`,
          normalizeJSON(diff())
        ),
      onSuccess: (data) => {
        space.roles.update(data);
        commitBase(pickEditable(role));
      },
      onError: () => toast.error(t("roles.saveFailed"))
    });

    useSettingsDraft({
      dirty,
      saving: updatingRole,
      canSave: draft.name.trim() !== "",
      onSave: updateRole,
      onReset: reset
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
                      {option.id === space.id
                        ? t("roles.defaultPermissions")
                        : option.name}
                    </span>
                  </Stack>
                </Option>
              ))}
            </Select>
          </Stack>
          <Stack flex={1} />
          {canEdit && !isEveryone && (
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

        {!isEveryone && (
          <SettingsTabs
            label={role.name}
            tabs={tabs}
            current={tab}
            onChange={setTab}
          />
        )}

        {tab === "display" && (
          <SpaceRoleEditDisplay
            changes={draft}
            disabled={!canEdit}
            onChange={change}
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
            canEdit={canEdit}
          />
        )}
      </Stack>
    );
  }
);
