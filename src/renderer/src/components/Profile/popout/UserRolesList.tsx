import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { ProfileScrim } from "@components/Profile/shared/ProfileScrim";
import { getMemberRoles } from "@components/Profile/shared/profileBlockData.utils";
import {
  canAssignRole,
  filterRoles,
  getHierarchyContext
} from "@components/SpaceSettings/pages/people/roles/roleHierarchy.utils";
import type { CSSObject } from "@emotion/react";
import { formatColor, type ColorLike } from "@mutualzz/ui-core";
import {
  Box,
  InputDefault,
  Popover,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { PiCaretLeftBold } from "react-icons/pi";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  member: SpaceMember;
  max?: number;
}

interface RoleUpdate {
  role: Role;
  assign: boolean;
}

export const UserRolesList = observer(({ member, max = 6 }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  const space = member.space;
  const me = space?.members.me;
  const roles = getMemberRoles(member, Infinity);
  const canManageRoles = me?.canManageMember(member, "ManageRoles") ?? false;
  const hierarchyContext =
    canManageRoles && space && me ? getHierarchyContext(space, me) : null;
  const canEditRole = (role: Role) =>
    !!hierarchyContext && canAssignRole(hierarchyContext, role);
  const addableRoles =
    hierarchyContext && space
      ? space.roles.byHierarchy.filter(
          (role) =>
            !member.roles.has(role.id) && canAssignRole(hierarchyContext, role)
        )
      : [];
  const matchingRoles = filterRoles(addableRoles, search);

  const overflowing = roles.length > max;
  const visibleRoles =
    overflowing && !expanded ? roles.slice(0, max - 1) : roles;
  const hiddenCount = overflowing ? roles.length - (max - 1) : 0;
  const chipBackground = formatColor(theme.colors.neutral, {
    format: "hexa",
    alpha: 15
  });
  const chipHoverBackground = formatColor(theme.colors.neutral, {
    format: "hexa",
    alpha: 25
  });

  const chipButtonCss: CSSObject = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 24,
    padding: `${theme.spacing(0.75)} ${theme.spacing(2)}`,
    margin: 0,
    border: "none",
    borderRadius: 6,
    fontFamily: "inherit",
    fontSize: 12,
    fontWeight: 600,
    lineHeight: 1.2,
    color: theme.typography.colors.muted,
    background: chipBackground,
    cursor: "pointer",
    userSelect: "none",
    transition: "background 0.2s ease, color 0.2s ease",
    ":hover": {
      background: chipHoverBackground,
      color: theme.typography.colors.primary
    },
    ":focus-visible": {
      outline: `2px solid ${theme.colors.primary}`,
      outlineOffset: 1
    }
  };

  const { mutate: updateRole, isPending: updatingRole } = useMutation({
    mutationKey: ["popout-member-role", member.spaceId, member.userId],
    mutationFn: async ({ role, assign }: RoleUpdate) => {
      if (!canManageRoles)
        throw new Error(tSpace("roles.hierarchy.cantManageMember"));
      if (!canEditRole(role))
        throw new Error(tSpace("roles.hierarchy.cantAssign"));
      if (assign) return member.addRole(role);
      return member.removeRole(role);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : tSpace("roles.hierarchy.failedUpdateRole")
      );
    }
  });

  if (roles.length === 0 && !canManageRoles) return null;

  const roleColor = (role: Role) => role.color || theme.colors.neutral;

  return (
    <ProfileScrim>
      <Typography
        level="body-xs"
        fontWeight={700}
        textColor="muted"
        css={{ marginBottom: theme.spacing(1.5) }}
      >
        {t("contextMenu.roles")}
      </Typography>
      <Stack
        direction="row"
        alignItems="center"
        flexWrap="wrap"
        role="list"
        aria-label={t("contextMenu.roles")}
        gap={1.5}
      >
        {visibleRoles.map((role) => {
          const removable = canEditRole(role);

          return (
            <Stack
              key={role.id}
              role="listitem"
              direction="row"
              alignItems="center"
              spacing={0.5}
              px={0.75}
              py={0.25}
              borderRadius={6}
              border={`1px solid ${roleColor(role)}`}
              css={{
                "&:hover .roleDot, &:focus-within .roleDot": {
                  opacity: removable ? 0 : 1
                },
                "&:hover .roleRemoveIcon, &:focus-within .roleRemoveIcon": {
                  opacity: 1
                }
              }}
            >
              {removable ? (
                <button
                  type="button"
                  aria-label={t("profilePopout.removeRole", {
                    role: markdownToPlainText(role.name)
                  })}
                  disabled={updatingRole}
                  onClick={(event) => {
                    event.stopPropagation();
                    updateRole({ role, assign: false });
                  }}
                  css={{
                    position: "relative",
                    display: "inline-flex",
                    width: 12,
                    height: 12,
                    padding: 0,
                    margin: 0,
                    border: "none",
                    background: "transparent",
                    color: theme.typography.colors.primary,
                    cursor: "pointer",
                    ":focus-visible": {
                      outline: `2px solid ${theme.colors.primary}`,
                      outlineOffset: 1,
                      borderRadius: 999
                    }
                  }}
                >
                  <Box
                    className="roleDot"
                    position="absolute"
                    top={0.5}
                    left={0.5}
                    width={10}
                    height={10}
                    borderRadius={999}
                    css={{
                      background: roleColor(role),
                      transition: "opacity 0.15s ease"
                    }}
                  />
                  <XIcon
                    className="roleRemoveIcon"
                    size={12}
                    weight="bold"
                    css={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      opacity: 0,
                      transition: "opacity 0.15s ease"
                    }}
                  />
                </button>
              ) : (
                <Box
                  width={10}
                  height={10}
                  borderRadius={999}
                  css={{ background: roleColor(role) }}
                />
              )}
              <RoleIcon role={role} respectSetting={false} size="1.2em" />
              <Typography level="body-xs" fontWeight={600}>
                <RoleName
                  name={role.name}
                  spaceId={role.spaceId}
                  textColor={role.color as ColorLike}
                />
              </Typography>
            </Stack>
          );
        })}
        {overflowing && (
          <span role="listitem" css={{ display: "inline-flex" }}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={
                expanded
                  ? t("profilePopout.showFewerRoles")
                  : t("profilePopout.moreRoles", { count: hiddenCount })
              }
              onClick={(event) => {
                event.stopPropagation();
                setExpanded((current) => !current);
              }}
              css={chipButtonCss}
            >
              {expanded ? <PiCaretLeftBold size={12} /> : `+${hiddenCount}`}
            </button>
          </span>
        )}
        {canManageRoles && (
          <span role="listitem" css={{ display: "inline-flex" }}>
            <Popover
              placement="bottom"
              align="start"
              isOpen={pickerOpen}
              onOpenChange={(open) => {
                setPickerOpen(open);
                if (!open) setSearch("");
              }}
              closeOnClickOutside
              surfaceRole="popout"
              elevation={8}
              p={1}
              css={{ width: 240 }}
              trigger={
                <button
                  type="button"
                  aria-label={t("profilePopout.addRole")}
                  css={{
                    ...chipButtonCss,
                    padding: `${theme.spacing(0.75)} ${theme.spacing(1.5)}`
                  }}
                >
                  <PlusIcon size={12} weight="bold" />
                </button>
              }
            >
              <Stack direction="column" spacing={0.75}>
                <InputDefault
                  autoFocus
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={tSpace("roles.searchPlaceholder")}
                  startDecorator={<MagnifyingGlassIcon />}
                />
                <Stack
                  direction="column"
                  css={{ maxHeight: 240, overflowY: "auto" }}
                >
                  {matchingRoles.length === 0 ? (
                    <Typography
                      level="body-sm"
                      textColor="muted"
                      css={{
                        padding: `${theme.spacing(1.5)} ${theme.spacing(2)}`
                      }}
                    >
                      {t("contextMenu.noRolesToAssign")}
                    </Typography>
                  ) : (
                    matchingRoles.map((role) => (
                      <button
                        key={role.id}
                        type="button"
                        disabled={updatingRole}
                        onClick={() => {
                          updateRole({ role, assign: true });
                          setPickerOpen(false);
                          setSearch("");
                        }}
                        css={{
                          display: "flex",
                          alignItems: "center",
                          gap: theme.spacing(2),
                          width: "100%",
                          padding: `${theme.spacing(1.5)} ${theme.spacing(2)}`,
                          margin: 0,
                          border: "none",
                          borderRadius: 6,
                          fontFamily: "inherit",
                          fontSize: 14,
                          textAlign: "left",
                          color: theme.typography.colors.primary,
                          background: "transparent",
                          cursor: "pointer",
                          ":hover": { background: chipBackground },
                          ":focus-visible": {
                            outline: `2px solid ${theme.colors.primary}`,
                            outlineOffset: -2
                          }
                        }}
                      >
                        <Box
                          width={10}
                          height={10}
                          flexShrink={0}
                          borderRadius={999}
                          css={{ background: roleColor(role) }}
                        />
                        <RoleIcon
                          role={role}
                          respectSetting={false}
                          withTooltip={false}
                          size="1.2em"
                        />
                        <span
                          css={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap"
                          }}
                        >
                          <RoleName
                            name={role.name}
                            spaceId={role.spaceId}
                            textColor={role.color as ColorLike}
                          />
                        </span>
                      </button>
                    ))
                  )}
                </Stack>
              </Stack>
            </Popover>
          </span>
        )}
      </Stack>
    </ProfileScrim>
  );
});
