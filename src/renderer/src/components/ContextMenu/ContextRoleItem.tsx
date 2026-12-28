import type { ColorLike } from "@mutualzz/ui-core";
import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { observer } from "mobx-react-lite";
import { ContextItem } from "@components/ContextItem";
import { Checkbox, Stack, Typography } from "@mutualzz/ui-web";
import styled from "@emotion/styled";
import { type Role } from "@stores/objects/Role";
import {
  RoleHierarchyLock,
  getBotRoleTooltip,
  getRoleHierarchyAssignTooltip
} from "@components/SpaceSettings/pages/people/roles/RoleHierarchyLock";

const RoleColorBlob = styled("span")<{ color: string }>(({ color }) => ({
  width: 12,
  height: 12,
  backgroundColor: color,
  borderRadius: "50%"
}));

interface RoleItemProps {
  role: Role;
  canManage: boolean;
  toggleRole: (role: Role) => void;
  hasRole: boolean;
  toggling: boolean;
  locked?: boolean;
}

export const ContextRoleItem = observer(
  ({
    role,
    hasRole,
    canManage,
    toggleRole,
    toggling,
    locked = false
  }: RoleItemProps) => {
    const interactive = canManage && !locked;

    return (
      <ContextItem
        variant="plain"
        disabled={toggling || locked}
        onClick={() => {
          if (interactive) toggleRole(role);
        }}
        closeOnClick={false}
        style={{
          flex: 0
        }}
      >
        <Stack justifyContent="space-between" flex={1} alignItems="center">
          <Stack alignItems="center" spacing={1.25}>
            <RoleColorBlob color={role.color} />
            <RoleIcon role={role} respectSetting={false} withTooltip={false} />
            <Typography level="body-sm">
              <RoleName
                name={role.name}
                spaceId={role.spaceId}
                textColor={role.color as ColorLike}
              />
            </Typography>
          </Stack>

          {locked ? (
            <RoleHierarchyLock
              size={14}
              tooltip={
                role.botUserId
                  ? getBotRoleTooltip()
                  : getRoleHierarchyAssignTooltip()
              }
            />
          ) : canManage ? (
            <Checkbox
              disabled={toggling}
              color="neutral"
              checked={hasRole}
              onClick={(e) => {
                e.stopPropagation();
                toggleRole(role);
              }}
            />
          ) : undefined}
        </Stack>
      </ContextItem>
    );
  }
);
