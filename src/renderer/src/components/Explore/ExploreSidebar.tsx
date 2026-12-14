import { Button } from "@components/Button";
import { QuickSwitcherButton } from "@components/QuickSwitcher/QuickSwitcherButton";
import { Stack } from "@mutualzz/ui-web";
import { CompassIcon, StarIcon } from "@phosphor-icons/react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

type ExplorePath = "/explore" | "/explore/featured";

interface ExploreNavItem {
  path: ExplorePath;
  label: string;
  icon: ReactNode;
  isActive: (pathname: string) => boolean;
}

export const ExploreSidebar = observer(() => {
  const { t } = useTranslation("space");
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const items: ExploreNavItem[] = [
    {
      path: "/explore",
      label: t("explore.sidebar.all"),
      icon: <CompassIcon weight="fill" />,
      isActive: (currentPath) =>
        currentPath === "/explore" || currentPath === "/explore/"
    },
    {
      path: "/explore/featured",
      label: t("explore.sidebar.featured"),
      icon: <StarIcon weight="fill" />,
      isActive: (currentPath) => currentPath.startsWith("/explore/featured")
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
