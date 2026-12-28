import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Button, Divider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ArrowLeftIcon, type Icon } from "@phosphor-icons/react";
import { useMediaQuery } from "@react-hookz/web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const formatCount = (count: number) => (count > 99 ? "99+" : String(count));

interface PanelNavButtonProps {
  icon: Icon;
  label: string;
  active?: boolean;
  collapsed: boolean;
  count?: number;
  onClick: () => void;
}

export const PanelNavButton = ({
  icon: NavIcon,
  label,
  active = false,
  collapsed,
  count = 0,
  onClick
}: PanelNavButtonProps) => {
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

interface PanelNavGroupProps {
  label?: string;
  collapsed: boolean;
  children: ReactNode;
}

export const PanelNavGroup = ({
  label,
  collapsed,
  children
}: PanelNavGroupProps) => (
  <Stack direction="column" spacing={0.5}>
    {label &&
      (collapsed ? (
        <Divider css={{ opacity: 0.25 }} lineColor="muted" />
      ) : (
        <Typography
          level="body-xs"
          textColor="muted"
          fontWeight={700}
          px={1.5}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {label}
        </Typography>
      ))}
    {children}
  </Stack>
);

interface PanelSidebarProps {
  title: string;
  icon: Icon;
  onExit: () => void;
  children: (collapsed: boolean) => ReactNode;
}

export const PanelSidebar = observer(
  ({ title, icon: TitleIcon, onExit, children }: PanelSidebarProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("staff");
    const collapsed =
      useMediaQuery(theme.breakpoints.down("md").replace("@media", "")) ??
      false;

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
          <TitleIcon size={22} weight="fill" />
          {!collapsed && (
            <Typography level="title-sm" fontFamily="monospace">
              {title}
            </Typography>
          )}
        </Stack>

        <Stack direction="column" spacing={3} flex={1}>
          {children(collapsed)}
        </Stack>

        <PanelNavButton
          icon={ArrowLeftIcon}
          label={t("exit")}
          collapsed={collapsed}
          onClick={onExit}
        />
      </Paper>
    );
  }
);
