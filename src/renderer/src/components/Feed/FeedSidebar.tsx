import { Button } from "@components/Button";
import { QuickSwitcherButton } from "@components/QuickSwitcher/QuickSwitcherButton";
import { Stack } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  ScribbleIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

type FeedPath = "/feed" | "/feed/friends" | "/feed/saved";

interface FeedNavItem {
  path: FeedPath;
  label: string;
  icon: ReactNode;
  isActive: (pathname: string) => boolean;
}

export const FeedSidebar = observer(() => {
  const { t } = useTranslation("chat");
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const items: FeedNavItem[] = [
    {
      path: "/feed",
      label: t("feed.sidebar.explore"),
      icon: <ScribbleIcon weight="fill" />,
      isActive: (currentPath) =>
        currentPath === "/feed" || currentPath === "/feed/"
    },
    {
      path: "/feed/friends",
      label: t("feed.sidebar.friends"),
      icon: <UsersIcon weight="fill" />,
      isActive: (currentPath) => currentPath.startsWith("/feed/friends")
    },
    {
      path: "/feed/saved",
      label: t("feed.sidebar.saves"),
      icon: <BookmarkSimpleIcon weight="fill" />,
      isActive: (currentPath) => currentPath.startsWith("/feed/saved")
    }
  ];

  return (
    <Stack width="100%" height="100%" minHeight={0} direction="column">
      <Stack direction="column" p={1.75} spacing={1.25}>
        <QuickSwitcherButton />
        {items.map((item) => (
          <Button
            key={item.path}
            fullWidth
            startDecorator={item.icon}
            horizontalAlign="left"
            variant={item.isActive(pathname) ? "soft" : "plain"}
            onClick={() => navigate({ to: item.path })}
          >
            {item.label}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
});
