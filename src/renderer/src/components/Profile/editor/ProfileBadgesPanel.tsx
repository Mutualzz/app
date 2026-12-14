import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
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
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  type BadgeFlag,
  type BitField,
  getOrderedBadges,
  isAlwaysVisibleBadge,
  normalizeBadgeSettings,
  type UserFlags
} from "@mutualzz/bitfield";
import type { APIBadgeSettings } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  DotsSixVerticalIcon,
  EyeIcon,
  EyeSlashIcon,
  LockSimpleIcon
} from "@phosphor-icons/react";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const BADGE_ICON_SIZE = 20;

interface Props {
  flags: BitField<UserFlags>;
  value: APIBadgeSettings | null;
  onChange: (value: APIBadgeSettings | null) => void;
}

interface BadgeRowProps {
  badge: BadgeFlag;
  hidden: boolean;
  onToggleHidden: () => void;
}

const BadgeRow = ({ badge, hidden, onToggleHidden }: BadgeRowProps) => {
  const { t } = useTranslation(["settings", "common"]);
  const { theme } = useTheme();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: badge });

  const label = t(`common:badges.${badge}`);
  const toggleLabel = hidden
    ? t("profile.inspector.appearance.badges.show")
    : t("profile.inspector.appearance.badges.hide");

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      css={{
        display: "flex",
        alignItems: "center",
        gap: theme.spacing(2),
        padding: `${theme.spacing(1)} ${theme.spacing(1.5)}`,
        borderRadius: 6,
        cursor: "grab",
        zIndex: isDragging ? 1 : undefined,
        opacity: isDragging ? 0.7 : 1
      }}
    >
      <DotsSixVerticalIcon size={14} css={{ flexShrink: 0, opacity: 0.5 }} />
      <img
        src={REST.makeCDNUrl(`/badges/${badge}`)}
        alt=""
        width={BADGE_ICON_SIZE}
        height={BADGE_ICON_SIZE}
        draggable={false}
        css={{ display: "block", flexShrink: 0, opacity: hidden ? 0.4 : 1 }}
      />
      <Typography
        level="body-sm"
        css={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          opacity: hidden ? 0.5 : 1
        }}
      >
        {label}
      </Typography>
      {isAlwaysVisibleBadge(badge) ? (
        <Tooltip content={t("profile.inspector.appearance.badges.alwaysShown")}>
          <span
            aria-label={t("profile.inspector.appearance.badges.alwaysShown")}
            css={{ display: "flex", padding: theme.spacing(1), opacity: 0.5 }}
          >
            <LockSimpleIcon size={14} />
          </span>
        </Tooltip>
      ) : (
        <Tooltip content={toggleLabel}>
          <IconButton
            size="sm"
            aria-label={toggleLabel}
            aria-pressed={hidden}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleHidden}
          >
            {hidden ? <EyeSlashIcon /> : <EyeIcon />}
          </IconButton>
        </Tooltip>
      )}
    </div>
  );
};

export const ProfileBadgesPanel = observer(
  ({ flags, value, onChange }: Props) => {
    const { t } = useTranslation("settings");
    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
    );

    const badges = getOrderedBadges(flags.toBigInt(), value?.order);
    const hiddenBadges = value?.hidden ?? [];

    const commit = (order: readonly string[], hidden: readonly string[]) =>
      onChange(normalizeBadgeSettings({ order, hidden }));

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) return;
      const oldIndex = badges.indexOf(active.id as BadgeFlag);
      const newIndex = badges.indexOf(over.id as BadgeFlag);
      if (oldIndex < 0 || newIndex < 0) return;
      commit(arrayMove(badges, oldIndex, newIndex), hiddenBadges);
    };

    const toggleHidden = (badge: BadgeFlag) =>
      commit(
        value?.order ?? [],
        hiddenBadges.includes(badge)
          ? hiddenBadges.filter((hiddenBadge) => hiddenBadge !== badge)
          : [...hiddenBadges, badge]
      );

    return (
      <Stack direction="column" spacing={1}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={badges}
            strategy={verticalListSortingStrategy}
          >
            <Stack direction="column" spacing={0.25}>
              {badges.map((badge) => (
                <BadgeRow
                  key={badge}
                  badge={badge}
                  hidden={
                    !isAlwaysVisibleBadge(badge) && hiddenBadges.includes(badge)
                  }
                  onToggleHidden={() => toggleHidden(badge)}
                />
              ))}
            </Stack>
          </SortableContext>
        </DndContext>
        {value && (
          <Button
            size="sm"
            color="neutral"
            onClick={() => onChange(null)}
            css={{ alignSelf: "flex-start" }}
          >
            {t("profile.inspector.appearance.badges.reset")}
          </Button>
        )}
      </Stack>
    );
  }
);
