import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { Tooltip } from "@components/Tooltip";
import { useMenu } from "@contexts/ContextMenu.context";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  CaretRightIcon,
  DotsSixVerticalIcon,
  ShieldIcon,
  UserIcon,
  UsersFourIcon
} from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RoleHierarchyLock } from "./RoleHierarchyLock";

interface RoleRowProps {
  space: Space;
  role: Role;
  memberCount?: number;
  leading?: ReactNode;
  first?: boolean;
  onOpen: () => void;
}

const LEADING_WIDTH = 24;
const rowDivider = `1px solid ${mixTransparent(typographyColorVar("primary"), 10)}`;

export const RoleRow = observer(
  ({ space, role, memberCount, leading, first, onOpen }: RoleRowProps) => {
    const { t } = useTranslation("space");
    const { openContextMenu } = useMenu();
    const isEveryone = role.id === space.id;

    return (
      <Stack
        direction="row"
        alignItems="center"
        pl={3}
        onContextMenu={(event) =>
          openContextMenu(event, { type: "role", space, role })
        }
        css={{
          borderTop: first ? "none" : rowDivider,
          "&:hover": {
            backgroundColor: mixTransparent(typographyColorVar("primary"), 6)
          }
        }}
      >
        <Stack
          flexShrink={0}
          width={LEADING_WIDTH}
          alignItems="center"
          justifyContent="center"
        >
          {leading}
        </Stack>
        <button
          type="button"
          onClick={onOpen}
          css={{
            appearance: "none",
            border: "none",
            background: "transparent",
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "14px 16px 14px 8px",
            textAlign: "left",
            fontFamily: "inherit",
            color: "inherit",
            cursor: "pointer",
            "&:focus-visible": {
              outline: `2px solid ${themeColorVar("primary")}`,
              outlineOffset: -2
            }
          }}
        >
          {isEveryone ? (
            <UsersFourIcon weight="fill" size={18} css={{ flexShrink: 0 }} />
          ) : (
            <ShieldIcon
              weight="fill"
              size={18}
              color={role.color}
              css={{ flexShrink: 0 }}
            />
          )}
          <Stack direction="column" flex={1} minWidth={0}>
            {isEveryone ? (
              <Typography
                level="body-md"
                fontWeight="bold"
                css={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {t("roles.defaultPermissions")}
              </Typography>
            ) : (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                minWidth={0}
              >
                <RoleIcon
                  role={role}
                  respectSetting={false}
                  withTooltip={false}
                />
                <Typography
                  level="body-md"
                  fontWeight="bold"
                  css={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  <RoleName
                    name={role.name}
                    spaceId={role.spaceId}
                    nameStyle={role.nameStyle}
                  />
                </Typography>
              </Stack>
            )}
            {isEveryone && (
              <Typography level="body-xs" textColor="muted">
                {t("roles.everyoneSubtitle")}
              </Typography>
            )}
          </Stack>
          {!isEveryone && memberCount !== undefined && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              role="img"
              aria-label={t("roles.memberCount", { count: memberCount })}
            >
              <Typography level="body-sm" textColor="muted">
                {memberCount}
              </Typography>
              <UserIcon size={14} css={{ opacity: 0.6 }} />
            </Stack>
          )}
          <CaretRightIcon size={14} css={{ flexShrink: 0, opacity: 0.6 }} />
        </button>
      </Stack>
    );
  }
);

export const LockedRoleRow = (props: RoleRowProps) => {
  const { t } = useTranslation("space");

  return (
    <RoleRow
      {...props}
      leading={
        <RoleHierarchyLock
          size={14}
          tooltip={t("roles.hierarchy.cantEditRole")}
        />
      }
    />
  );
};

export const SortableRoleRow = (props: RoleRowProps) => {
  const { t } = useTranslation("space");
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: props.role.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        position: "relative",
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 1 : undefined
      }}
    >
      <RoleRow
        {...props}
        leading={
          <Tooltip content={t("roles.hierarchy.dragToReorder")} placement="top">
            <Stack
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={t("roles.hierarchy.dragToReorder")}
              alignItems="center"
              justifyContent="center"
              css={{
                cursor: "grab",
                opacity: 0.6,
                touchAction: "none",
                "&:hover": { opacity: 1 }
              }}
            >
              <DotsSixVerticalIcon size={18} weight="bold" />
            </Stack>
          </Tooltip>
        }
      />
    </div>
  );
};
