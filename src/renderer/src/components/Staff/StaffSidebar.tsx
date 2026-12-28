import {
  PanelNavButton,
  PanelNavGroup,
  PanelSidebar
} from "@components/Panel/PanelSidebar";
import { useAppStore } from "@hooks/useStores";
import { resolveResumePath } from "@mutualzz/client";
import {
  ClockCounterClockwiseIcon,
  CompassIcon,
  FlaskIcon,
  GavelIcon,
  HandshakeIcon,
  HeartbeatIcon,
  type Icon,
  LifebuoyIcon,
  LinkBreakIcon,
  MagnifyingGlassIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  ShieldIcon,
  ShieldWarningIcon,
  WarningIcon
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { STAFF_QUEUE_COUNTS_KEY, type StaffQueue } from "./staffQueues";

type StaffNavPath =
  | "/staff"
  | "/staff/reports"
  | "/staff/child-safety"
  | "/staff/safety-review"
  | "/staff/link-signals"
  | "/staff/appeals"
  | "/staff/support"
  | "/staff/applications"
  | "/staff/discovery"
  | "/staff/activity"
  | "/staff/changelogs"
  | "/staff/status"
  | "/staff/playground";

interface StaffNavItem {
  path: StaffNavPath;
  labelKey:
    | "nav.lookup"
    | "nav.reports"
    | "nav.childSafety"
    | "nav.safetyReview"
    | "nav.linkSignals"
    | "nav.appeals"
    | "nav.support"
    | "nav.applications"
    | "nav.discovery"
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
        path: "/staff/child-safety",
        labelKey: "nav.childSafety",
        icon: ShieldWarningIcon,
        queue: "childSafety"
      },
      {
        path: "/staff/safety-review",
        labelKey: "nav.safetyReview",
        icon: ShieldCheckIcon,
        queue: "safetyReview"
      },
      {
        path: "/staff/link-signals",
        labelKey: "nav.linkSignals",
        icon: LinkBreakIcon,
        queue: "linkSignals"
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
      },
      {
        path: "/staff/discovery",
        labelKey: "nav.discovery",
        icon: CompassIcon,
        queue: "discovery"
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

export const StaffSidebar = observer(() => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const pathname = useLocation({ select: (location) => location.pathname });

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
    <PanelSidebar title={t("title")} icon={ShieldIcon} onExit={exitPanel}>
      {(collapsed) =>
        navGroups.map((group) => (
          <PanelNavGroup
            key={group.labelKey ?? "lookup"}
            label={group.labelKey && t(group.labelKey)}
            collapsed={collapsed}
          >
            {group.items
              .filter((item) => !item.developerOnly || app.account?.isDeveloper)
              .map((item) => (
                <PanelNavButton
                  key={item.path}
                  icon={item.icon}
                  label={t(item.labelKey)}
                  active={isActivePath(pathname, item.path)}
                  collapsed={collapsed}
                  count={item.queue ? counts?.[item.queue] : undefined}
                  onClick={() => navigate({ to: item.path })}
                />
              ))}
          </PanelNavGroup>
        ))
      }
    </PanelSidebar>
  );
});
