import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  canAssignRole,
  filterRoles,
  getHierarchyContext,
  getPositionCeiling,
  reorderRolesFromDrag,
  splitRolesByHierarchy
} from "./roleHierarchy.utils";
import { useRoleMemberCounts } from "./roleMembers";
import { LockedRoleRow, RoleRow, SortableRoleRow } from "./RoleRow";
import { SpaceRoleEdit } from "./SpaceRoleEdit";

interface Props {
  space: Space;
}

export const SpaceRolesSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const [search, setSearch] = useState("");
  const [currentRoleId, setCurrentRoleId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const { data: memberCounts } = useRoleMemberCounts(space.id);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const { mutate: createRole, isPending: creatingRole } = useMutation({
    mutationKey: ["create-role", space.id],
    mutationFn: async () => space.roles.create(),
    onSuccess: (data) => setCurrentRoleId(space.roles.add(data).id)
  });

  const hierarchyContext = getHierarchyContext(space, space.members.me);
  const currentRole = currentRoleId
    ? space.roles.get(currentRoleId)
    : undefined;

  const memberCountOf = (role: Role) =>
    memberCounts && (memberCounts[role.id] ?? 0);

  if (currentRole)
    return (
      <SpaceRoleEdit
        key={currentRole.id}
        space={space}
        role={currentRole}
        canEdit={
          hierarchyContext.canManageRoles &&
          canAssignRole(hierarchyContext, currentRole)
        }
        memberCount={memberCountOf(currentRole)}
        onOpenRole={setCurrentRoleId}
      />
    );

  const everyoneRole = space.roles.everyone;
  const { fixedRoles, reorderableRoles } = splitRolesByHierarchy(
    space.roles.byHierarchy,
    hierarchyContext
  );
  const isSearching = search.trim() !== "";
  const visibleFixedRoles = filterRoles(fixedRoles, search);
  const visibleReorderableRoles = filterRoles(reorderableRoles, search);
  const hasVisibleRoles =
    visibleFixedRoles.length + visibleReorderableRoles.length > 0;
  const canDragRoles =
    hierarchyContext.canReorder && !isSearching && !isReordering;

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;

    setIsReordering(true);
    try {
      await reorderRolesFromDrag(
        space,
        reorderableRoles,
        active.id,
        over.id,
        hierarchyContext,
        getPositionCeiling(fixedRoles, reorderableRoles.length)
      );
    } finally {
      setIsReordering(false);
    }
  };

  const getRowProps = (role: Role, first: boolean) => ({
    space,
    role,
    first,
    memberCount: memberCountOf(role),
    onOpen: () => setCurrentRoleId(role.id)
  });

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="row" alignItems="center" spacing={3}>
        <Input
          startDecorator={<MagnifyingGlassIcon />}
          placeholder={t("roles.searchPlaceholder")}
          aria-label={t("roles.searchPlaceholder")}
          fullWidth
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Button
          color="primary"
          disabled={creatingRole}
          onClick={() => createRole()}
          css={{ flexShrink: 0 }}
        >
          {t("actions.createRole")}
        </Button>
      </Stack>

      {hierarchyContext.canReorder && (
        <Typography level="body-xs" textColor="muted">
          {t("roles.hierarchyHint")}
        </Typography>
      )}

      <SettingsCard px={0} py={0} spacing={0} overflow="hidden">
        {!hasVisibleRoles && (
          <Typography
            level="body-sm"
            textColor="muted"
            textAlign="center"
            py={8}
          >
            {isSearching ? t("roles.emptySearch") : t("roles.empty")}
          </Typography>
        )}

        {visibleFixedRoles.map((role, index) => (
          <LockedRoleRow key={role.id} {...getRowProps(role, index === 0)} />
        ))}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={visibleReorderableRoles.map((role) => role.id)}
            strategy={verticalListSortingStrategy}
            disabled={!canDragRoles}
          >
            {visibleReorderableRoles.map((role, index) => {
              const rowProps = getRowProps(
                role,
                index === 0 && visibleFixedRoles.length === 0
              );

              return canDragRoles ? (
                <SortableRoleRow key={role.id} {...rowProps} />
              ) : (
                <RoleRow key={role.id} {...rowProps} />
              );
            })}
          </SortableContext>
        </DndContext>

        {everyoneRole && !isSearching && (
          <RoleRow {...getRowProps(everyoneRole, false)} />
        )}
      </SettingsCard>
    </Stack>
  );
});
