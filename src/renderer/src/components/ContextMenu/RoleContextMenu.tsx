import { observer } from "mobx-react-lite";
import type { Space } from "@stores/objects/Space";
import type { Role } from "@stores/objects/Role";
import { ContextMenu } from "@components/ContextMenu";
import { useAppStore } from "@hooks/useStores";
import { generateMenuIDs } from "@contexts/ContextMenu.context";
import {
  canAssignRole,
  getHierarchyContext
} from "@components/SpaceSettings/pages/people/roles/roleHierarchy.utils";
import { RoleActionConfirm } from "@components/Modals/RoleActionConfirm";
import { useModal } from "@contexts/Modal.context";
import { ContextItem } from "@components/ContextItem";
import { TrashIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
  role: Role;
}

export const RoleContextMenu = observer(({ space, role }: Props) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");

  const hierarchyContext = getHierarchyContext(space, space.members.me);
  const canDelete =
    role.id !== space.id &&
    hierarchyContext.canManageRoles &&
    canAssignRole(hierarchyContext, role);

  if (!canDelete) return null;

  return (
    <ContextMenu
      id={generateMenuIDs.role(space.id, role.id)}
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      key={`${space.id}-${role.id}`}
    >
      <ContextItem
        onClick={() =>
          openModal("delete-role", <RoleActionConfirm role={role} />)
        }
        endDecorator={<TrashIcon weight="fill" />}
        color="danger"
        size="sm"
      >
        {t("contextMenu.deleteRole")}
      </ContextItem>
    </ContextMenu>
  );
});
