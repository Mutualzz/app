import { AnimatedLogo } from "@components/Animated/AnimatedLogo";
import { Paper } from "@components/Paper";
import { type PillType, SidebarPill } from "@components/SidebarPill";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { type ComponentProps, type ReactNode, useState } from "react";

export const SIDEBAR_RAIL_WIDTH = "5rem";
export const SIDEBAR_RAIL_ITEM_SIZE = 40;

export const SidebarRailPaper = observer(
  ({ children, ...props }: Omit<ComponentProps<typeof Paper>, "width">) => {
    const app = useAppStore();

    return (
      <Paper
        width={SIDEBAR_RAIL_WIDTH}
        direction="column"
        pt={1}
        pb={1}
        spacing={2}
        variant="plain"
        boxShadow="none !important"
        elevation={app.settings?.preferEmbossed ? 1 : 0}
        alignItems="center"
        height="100%"
        flexShrink={0}
        overflow="hidden"
        {...props}
      >
        {children}
      </Paper>
    );
  }
);

export const SidebarRailSlot = ({
  children,
  pill,
  ...props
}: ComponentProps<typeof Stack> & { pill?: ReactNode }) => (
  <Stack
    alignItems="center"
    justifyContent="center"
    position="relative"
    width={SIDEBAR_RAIL_ITEM_SIZE}
    height={SIDEBAR_RAIL_ITEM_SIZE}
    flexShrink={0}
    {...props}
  >
    {pill}
    {children}
  </Stack>
);

export const SidebarRailScroll = ({
  children,
  ...props
}: ComponentProps<typeof Stack>) => (
  <Stack
    minHeight={0}
    width="100%"
    direction="column"
    alignItems="center"
    spacing={2}
    overflow="auto"
    css={{
      scrollbarWidth: "none",
      "&::-webkit-scrollbar": {
        display: "none"
      }
    }}
    {...props}
  >
    {children}
  </Stack>
);

export const SidebarRailDivider = () => (
  <Divider
    lineColor="muted"
    css={{ opacity: 0.25, alignSelf: "center", width: "75%", flexShrink: 0 }}
  />
);

const resolvePillType = (
  active: boolean,
  hovered: boolean,
  unread?: boolean
): PillType => {
  if (active) return "active";
  if (unread) return "unread";
  if (hovered) return "hover";
  return "none";
};

export const SidebarRailLogo = observer(
  ({
    tooltip,
    active = false,
    unread = false,
    onClick,
    badge
  }: {
    tooltip: string;
    active?: boolean;
    unread?: boolean;
    onClick?: () => void;
    badge?: ReactNode;
  }) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
      <Tooltip content={tooltip} placement="right">
        <SidebarRailSlot
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          pill={
            <SidebarPill type={resolvePillType(active, isHovered, unread)} />
          }
        >
          <AnimatedLogo
            css={{
              width: SIDEBAR_RAIL_ITEM_SIZE,
              height: SIDEBAR_RAIL_ITEM_SIZE,
              objectFit: "contain",
              cursor: onClick ? "pointer" : undefined,
              display: "block"
            }}
            initial={{ scale: 1 }}
            whileHover={{ scale: onClick ? 1.1 : 1 }}
            onClick={onClick}
          />
          {badge}
        </SidebarRailSlot>
      </Tooltip>
    );
  }
);
