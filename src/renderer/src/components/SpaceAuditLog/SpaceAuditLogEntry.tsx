import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type {
  APISpaceAuditLogChange,
  APISpaceAuditLogEntry,
  APIUser
} from "@mutualzz/types";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  CaretDownIcon,
  ChatsCircleIcon,
  ChatTextIcon,
  CubeIcon,
  GavelIcon,
  GearSixIcon,
  HashIcon,
  type Icon,
  PaletteIcon,
  PaperPlaneTiltIcon,
  PlugsConnectedIcon,
  RobotIcon,
  ShieldIcon,
  SmileyIcon,
  UserIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
  auditCategory,
  auditTone,
  changeKeyLabel,
  describeAuditChange,
  isPermissionKey,
  permissionChanges,
  sentenceKey,
  sentenceValues,
  visibleAuditChanges
} from "./spaceAuditLogLabels";

dayjs.extend(relativeTime);

interface Props {
  entry: APISpaceAuditLogEntry;
  space: Space | undefined;
  users: Map<string, APIUser>;
}

const categoryIcons: Record<string, Icon> = {
  space: GearSixIcon,
  channel: HashIcon,
  thread: ChatsCircleIcon,
  role: ShieldIcon,
  member: UserIcon,
  invite: PaperPlaneTiltIcon,
  expression: SmileyIcon,
  message: ChatTextIcon,
  theme: PaletteIcon,
  bridge: CubeIcon,
  automod: RobotIcon,
  bot: PlugsConnectedIcon
};

const bridgeChangeKeys = new Set([
  "settings",
  "server",
  "discord_bind",
  "discord_unbind",
  "voice_bind",
  "voice_unbind"
]);

interface ChangeRowProps {
  change: APISpaceAuditLogChange;
  action: string;
  space: Space | undefined;
}

const ChangeRow = ({ change, action, space }: ChangeRowProps) => {
  const { t } = useTranslation("space");
  const label = changeKeyLabel(change.key, t);

  if (isPermissionKey(change.key)) {
    const { added, removed } = permissionChanges(change.old, change.new, t);
    if (added.length === 0 && removed.length === 0) return null;

    return (
      <Stack direction="column" spacing={0.25}>
        <Typography level="body-xs" fontWeight={600}>
          {label}
        </Typography>
        {added.length > 0 && (
          <Typography level="body-xs" textColor="muted">
            {t("auditLog.added")}: {added.join(", ")}
          </Typography>
        )}
        {removed.length > 0 && (
          <Typography level="body-xs" textColor="muted">
            {t("auditLog.removed")}: {removed.join(", ")}
          </Typography>
        )}
      </Stack>
    );
  }

  const display = describeAuditChange(change, action, space, t);
  if (!display) return null;

  return (
    <Stack direction="column" spacing={0.25}>
      <Typography level="body-xs" fontWeight={600}>
        {label}
      </Typography>
      <Typography
        level="body-xs"
        textColor="muted"
        css={{ wordBreak: "break-word" }}
      >
        {display.kind === "summary" ? (
          display.text
        ) : (
          <>
            {display.old !== undefined && (
              <span
                css={{
                  textDecoration:
                    display.new !== undefined ? "line-through" : undefined
                }}
              >
                {display.old}
              </span>
            )}
            {display.old !== undefined && display.new !== undefined && " → "}
            {display.new !== undefined && <span>{display.new}</span>}
          </>
        )}
      </Typography>
    </Stack>
  );
};

export const SpaceAuditLogEntry = observer(({ entry, space, users }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const { t: tChat } = useTranslation("chat");
  const [expanded, setExpanded] = useState(false);

  const actor = entry.actorId ? users.get(entry.actorId) : undefined;
  const values = sentenceValues(entry, {
    space,
    users,
    unknown: t("auditLog.unknown"),
    deletedUser: tChat("deletedUser"),
    automod: t("automod.name")
  });

  const visibleChanges = visibleAuditChanges(entry, space, t);
  const canExpand = visibleChanges.length > 0;

  const category = auditCategory(entry.action);
  const CategoryIcon: Icon =
    entry.action === "member.ban" || entry.action === "member.unban"
      ? GavelIcon
      : (categoryIcons[category] ?? GearSixIcon);

  const tone = auditTone(entry.action);
  const toneColor =
    tone === "success"
      ? theme.colors.success
      : tone === "danger"
        ? theme.colors.danger
        : theme.typography.colors.muted;

  const bridgeChange = entry.metadata?.change;
  const createdAt = dayjs(entry.createdAt);

  return (
    <Paper
      variant="soft"
      borderRadius={10}
      p={1.5}
      boxShadow="none !important"
      direction="column"
      spacing={1.25}
      elevation={app.settings?.preferEmbossed ? 1 : 0}
    >
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="flex-start"
        role={canExpand ? "button" : undefined}
        tabIndex={canExpand ? 0 : undefined}
        aria-expanded={canExpand ? expanded : undefined}
        onClick={canExpand ? () => setExpanded((open) => !open) : undefined}
        onKeyDown={
          canExpand
            ? (event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                setExpanded((open) => !open);
              }
            : undefined
        }
        css={{ cursor: canExpand ? "pointer" : undefined }}
      >
        {!entry.actorId && category === "automod" ? (
          <Stack
            width={28}
            height={28}
            flexShrink={0}
            alignItems="center"
            justifyContent="center"
          >
            <IconSlot size={20} color="accent">
              <RobotIcon weight="fill" />
            </IconSlot>
          </Stack>
        ) : (
          <UserAvatar user={actor} size="sm" disableContextMenu />
        )}
        <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
          <Typography level="body-sm" css={{ wordBreak: "break-word" }}>
            <Trans
              t={t}
              i18nKey={`auditLog.actions.${sentenceKey(entry)}`}
              values={values}
              components={{ bold: <b /> }}
            />
          </Typography>
          {typeof bridgeChange === "string" &&
            bridgeChangeKeys.has(bridgeChange) && (
              <Typography level="body-xs" textColor="muted">
                {t(`auditLog.bridgeChanges.${bridgeChange}`)}
              </Typography>
            )}
          {entry.reason && (
            <Typography level="body-xs" textColor="muted">
              {t("auditLog.reason", { reason: entry.reason })}
            </Typography>
          )}
          <Tooltip content={createdAt.format("MMM D, YYYY h:mm A")}>
            <Typography
              level="body-xs"
              textColor="muted"
              css={{ alignSelf: "flex-start" }}
            >
              {createdAt.fromNow()}
            </Typography>
          </Tooltip>
        </Stack>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <CategoryIcon size={16} weight="fill" color={toneColor} />
          {canExpand && (
            <Tooltip
              content={
                expanded ? t("auditLog.hideChanges") : t("auditLog.showChanges")
              }
            >
              <CaretDownIcon
                size={16}
                aria-hidden
                css={{
                  opacity: 0.6,
                  transition: "transform 0.15s ease",
                  transform: expanded ? "rotate(180deg)" : undefined
                }}
              />
            </Tooltip>
          )}
        </Stack>
      </Stack>

      {expanded && canExpand && (
        <Stack direction="column" spacing={1} pl={5.25}>
          {visibleChanges.map((change) => (
            <ChangeRow
              key={change.key}
              change={change}
              action={entry.action}
              space={space}
            />
          ))}
        </Stack>
      )}
    </Paper>
  );
});
