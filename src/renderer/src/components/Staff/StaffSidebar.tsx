import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { resolveResumePath } from "@mutualzz/client";
import { Button, Divider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  ArrowLeftIcon,
  ClockCounterClockwiseIcon,
  FlaskIcon,
  GavelIcon,
  HandshakeIcon,
  HeartbeatIcon,
  type Icon,
  LifebuoyIcon,
  MagnifyingGlassIcon,
  NewspaperIcon,
  ShieldIcon,
  WarningIcon
} from "@phosphor-icons/react";
import { useMediaQuery } from "@react-hookz/web";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { STAFF_QUEUE_COUNTS_KEY, type StaffQueue } from "./staffQueues";

type StaffNavPath =
  | "/staff"
  | "/staff/reports"
  | "/staff/appeals"
  | "/staff/support"
  | "/staff/applications"
  | "/staff/activity"
  | "/staff/changelogs"
  | "/staff/status"
  | "/staff/playground";

interface StaffNavItem {
  path: StaffNavPath;
  labelKey:
    | "nav.lookup"
    | "nav.reports"
    | "nav.appeals"
    | "nav.support"
    | "nav.applications"
    | "nav.activity"
    | "nav.changelogs"
    | "nav.status"
    | "nav.playground";
  icon: Icon;
  queue?: StaffQueue;
  developerOnly?: boolean;
}

interface StaffNavGroup {
  labelKey?: "nav.groups.queues" | "nav.groups.logs" | "nav.groups.tools";
  items: StaffNavItem[];
}

const navGroups: StaffNavGroup[] = [
  {
    items: [
      { path: "/staff", labelKey: "nav.lookup", icon: MagnifyingGlassIcon }
    ]
  },
  {
    labelKey: "nav.groups.queues",
    items: [
      {
        path: "/staff/reports",
        labelKey: "nav.reports",
        icon: WarningIcon,
        queue: "reports"
      },
      {
        path: "/staff/appeals",
        labelKey: "nav.appeals",
        icon: GavelIcon,
        queue: "appeals"
      },
      {
        path: "/staff/support",
        labelKey: "nav.support",
        icon: LifebuoyIcon,
        queue: "support"
      },
      {
        path: "/staff/applications",
        labelKey: "nav.applications",
        icon: HandshakeIcon,
        queue: "applications"
      }
    ]
  },
  {
    labelKey: "nav.groups.logs",
    items: [
      {
        path: "/staff/activity",
        labelKey: "nav.activity",
        icon: ClockCounterClockwiseIcon
      }
    ]
  },
  {
    labelKey: "nav.groups.tools",
    items: [
      {
        path: "/staff/changelogs",
        labelKey: "nav.changelogs",
        icon: NewspaperIcon,
        developerOnly: true
      },
      {
        path: "/staff/status",
        labelKey: "nav.status",
        icon: HeartbeatIcon,
        developerOnly: true
      },
      {
        path: "/staff/playground",
        labelKey: "nav.playground",
        icon: FlaskIcon
      }
    ]
  }
];

const isActivePath = (pathname: string, path: StaffNavPath) => {
  if (path === "/staff")
    return (
      pathname === "/staff" ||
      pathname === "/staff/" ||
      pathname.startsWith("/staff/users/") ||
      pathname.startsWith("/staff/spaces/")
    );

  return pathname === path || pathname.startsWith(`${path}/`);
};

const formatCount = (count: number) => (count > 99 ? "99+" : String(count));

interface StaffNavButtonProps {
  icon: Icon;
  label: string;
  active?: boolean;
  collapsed: boolean;
  count?: number;
  onClick: () => void;
}

const StaffNavButton = ({
  icon: NavIcon,
  label,
  active = false,
  collapsed,
  count = 0,
  onClick
}: StaffNavButtonProps) => {
  const accessibleLabel = count > 0 ? `${label} (${count})` : label;

  const button = (
    <Button
      fullWidth
      variant={active ? "soft" : "plain"}
      color={active ? "primary" : "neutral"}
      horizontalAlign={collapsed ? "center" : "left"}
      padding={6}
      aria-current={active ? "page" : undefined}
      aria-label={accessibleLabel}
      onClick={onClick}
      css={{ position: "relative", minWidth: 0 }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent={collapsed ? "center" : "flex-start"}
        spacing={1.5}
        width="100%"
        minWidth={0}
      >
        <NavIcon
          size={18}
          weight={active ? "fill" : "regular"}
          css={{ flexShrink: 0 }}
        />
        {!collapsed && (
          <Typography
            level="body-sm"
            fontWeight={active ? 700 : 500}
            textColor="inherit"
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {label}
          </Typography>
        )}
        {count > 0 && (
          <Paper
            variant="solid"
            color="danger"
            borderRadius={999}
            justifyContent="center"
            alignItems="center"
            px={1.25}
            minWidth={18}
            height={18}
            boxShadow="none !important"
            css={
              collapsed
                ? { position: "absolute", top: 0, right: 0 }
                : { marginLeft: "auto", flexShrink: 0 }
            }
          >
            <Typography level="body-xs" fontWeight={700} textColor="inherit">
              {formatCount(count)}
            </Typography>
          </Paper>
        )}
      </Stack>
    </Button>
  );

  return collapsed ? (
    <Tooltip content={accessibleLabel} placement="right">
      {button}
    </Tooltip>
  ) : (
    button
  );
};

export const StaffSidebar = observer(() => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { t } = useTranslation("staff");
  const pathname = useLocation({ select: (location) => location.pathname });
  const collapsed =
    useMediaQuery(theme.breakpoints.down("md").replace("@media", "")) ?? false;

  const { data: counts } = useQuery({
    queryKey: STAFF_QUEUE_COUNTS_KEY,
    queryFn: async () => {
      const ack = await app.gateway.getStaffQueueCounts();
      if (!ack.ok) throw new Error(ack.message);
      return ack.counts;
    }
  });

  const exitPanel = () =>
    navigate({
      to: resolveResumePath(
        app as Parameters<typeof resolveResumePath>[0],
        app.navigation.lastRoute,
        null,
        "desktop"
      )
    });

  return (
    <Paper
      direction="column"
      width={collapsed ? 60 : 220}
      height="100%"
      elevation={app.settings?.preferEmbossed ? 5 : 0}
      borderTop="0 !important"
      borderLeft="0 !important"
      borderBottom="0 !important"
      px={collapsed ? 1 : 2}
      py={3}
      spacing={3}
      overflow="auto"
      css={{ flexShrink: 0 }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent={collapsed ? "center" : "flex-start"}
        spacing={1.5}
        px={collapsed ? 0 : 1.5}
      >
        <ShieldIcon size={22} weight="fill" />
        {!collapsed && (
          <Typography level="title-sm" fontFamily="monospace">
            {t("title")}
          </Typography>
        )}
      </Stack>

      <Stack direction="column" spacing={3} flex={1}>
        {navGroups.map((group) => (
          <Stack
            key={group.labelKey ?? "lookup"}
            direction="column"
            spacing={0.5}
          >
            {group.labelKey &&
              (collapsed ? (
                <Divider css={{ opacity: 0.25 }} lineColor="muted" />
              ) : (
                <Typography
                  level="body-xs"
                  textColor="muted"
                  fontWeight={700}
                  px={1.5}
                >
                  {t(group.labelKey)}
                </Typography>
              ))}
            {group.items
              .filter((item) => !item.developerOnly || app.account?.isDeveloper)
              .map((item) => (
                <StaffNavButton
                  key={item.path}
                  icon={item.icon}
                  label={t(item.labelKey)}
                  active={isActivePath(pathname, item.path)}
                  collapsed={collapsed}
                  count={item.queue ? counts?.[item.queue] : undefined}
                  onClick={() => navigate({ to: item.path })}
                />
              ))}
          </Stack>
        ))}
      </Stack>

      <StaffNavButton
        icon={ArrowLeftIcon}
        label={t("exit")}
        collapsed={collapsed}
        onClick={exitPanel}
      />
    </Paper>
  );
});
