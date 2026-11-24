import { IconButton } from "@components/IconButton";
import { Logo } from "@components/Logo";
import {
  SIDEBAR_RAIL_ITEM_SIZE,
  SIDEBAR_RAIL_WIDTH,
  SidebarRailDivider,
  SidebarRailScroll,
  SidebarRailSlot
} from "@components/Navigation/SidebarRail";
import { SidebarPill } from "@components/SidebarPill";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { presenceStatusKeys } from "@mutualzz/i18n";
import { formatColor } from "@mutualzz/ui-core";
import { Avatar, Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  GearIcon,
  HeadphonesIcon,
  MicrophoneIcon,
  PlusCircleIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useTranslation } from "react-i18next";
import { MockChannelList } from "./MockChannelList";
import { PreviewAvatar, PreviewName } from "./MockParts";
import type { PreviewChannelRow, PreviewPerson } from "./usePreviewData";

const mockSpaces = [
  { acronym: "MS", pill: "active" },
  { acronym: "GN", pill: "unread" },
  { acronym: "DV", pill: "none" }
] as const;

interface Props {
  embossed: boolean;
  railSpaces: Space[];
  spaceName: string;
  channelRows: PreviewChannelRow[];
  you: PreviewPerson;
}

export const MockSidebar = ({
  embossed,
  railSpaces,
  spaceName,
  channelRows,
  you
}: Props) => {
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const surfaceVariant = embossed ? "elevation" : "outlined";
  const showsStatus =
    you.status === "online" || you.status === "idle" || you.status === "dnd";

  return (
    <Paper
      surfaceRole="chrome"
      variant="plain"
      elevation={embossed ? 1 : 0}
      position="relative"
      width={320}
      direction="column"
      flexShrink={0}
      height="100%"
    >
      <Stack flex={1} minHeight={0} direction="row">
        <Paper
          width={SIDEBAR_RAIL_WIDTH}
          direction="column"
          pt={1}
          pb={1}
          spacing={2}
          variant="plain"
          boxShadow="none !important"
          elevation={embossed ? 1 : 0}
          alignItems="center"
          height="100%"
          flexShrink={0}
          overflow="hidden"
        >
          <SidebarRailSlot pill={<SidebarPill type="none" />}>
            <Logo
              css={{
                width: SIDEBAR_RAIL_ITEM_SIZE,
                height: SIDEBAR_RAIL_ITEM_SIZE,
                objectFit: "contain",
                display: "block"
              }}
            />
          </SidebarRailSlot>

          <SidebarRailDivider />

          <SidebarRailScroll>
            {railSpaces.length > 0
              ? railSpaces.map((railSpace, index) => (
                  <SidebarRailSlot
                    key={railSpace.id}
                    pill={
                      <SidebarPill type={index === 0 ? "active" : "none"} />
                    }
                  >
                    <SpaceIcon
                      space={railSpace}
                      size={SIDEBAR_RAIL_ITEM_SIZE}
                      selected={index === 0}
                    />
                  </SidebarRailSlot>
                ))
              : mockSpaces.map((mockSpace) => (
                  <SidebarRailSlot
                    key={mockSpace.acronym}
                    pill={<SidebarPill type={mockSpace.pill} />}
                  >
                    <Avatar
                      size={SIDEBAR_RAIL_ITEM_SIZE}
                      variant="outlined"
                      color="primary"
                      elevation={5}
                      shape={mockSpace.pill === "active" ? 15 : 10}
                    >
                      <Typography level="body-sm">
                        {mockSpace.acronym}
                      </Typography>
                    </Avatar>
                  </SidebarRailSlot>
                ))}
          </SidebarRailScroll>

          <SidebarRailSlot>
            <IconButton size={36} css={{ borderRadius: 9999 }} variant="soft">
              <PlusCircleIcon weight="fill" />
            </IconButton>
          </SidebarRailSlot>
        </Paper>

        <Stack
          position="relative"
          flex={1}
          minWidth={0}
          height="100%"
          direction="row"
        >
          <MockChannelList
            embossed={embossed}
            spaceName={spaceName}
            channelRows={channelRows}
          />
        </Stack>
      </Stack>

      <Stack mb={2} ml={1} width="97.5%" flexShrink={0} direction="column">
        <Paper
          justifyContent="space-between"
          alignItems="center"
          px={2.5}
          py={1.25}
          variant={surfaceVariant}
          elevation={embossed ? 5 : 1}
          color="neutral"
          width="100%"
          spacing={1.25}
          borderRadius={15}
          minWidth="10rem"
          direction="row"
        >
          <Paper
            direction="row"
            alignItems="center"
            spacing={2.5}
            width="100%"
            px={1}
            py={0.25}
            minWidth={0}
            borderRadius={6}
            variant="plain"
            color={formatColor(theme.colors.neutral, {
              alpha: 90,
              format: "hexa"
            })}
          >
            <PreviewAvatar person={you} size={48} badge />
            <Stack direction="column" minWidth={0} flex={1}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                minWidth={0}
              >
                <Typography
                  level="body-sm"
                  whiteSpace="nowrap"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  minWidth={0}
                >
                  <PreviewName person={you} />
                </Typography>
              </Stack>
              {showsStatus && (
                <Typography fontSize={12} textColor="accent">
                  {tCommon(presenceStatusKeys[you.status])}
                </Typography>
              )}
            </Stack>
          </Paper>

          <Stack alignItems="center" direction="row" spacing={0.25} mr={1.25}>
            <IconButton variant="plain">
              <MicrophoneIcon weight="fill" />
            </IconButton>
            <IconButton variant="plain">
              <HeadphonesIcon weight="fill" />
            </IconButton>
            <IconButton variant="plain">
              <GearIcon weight="fill" />
            </IconButton>
          </Stack>
        </Paper>
      </Stack>
    </Paper>
  );
};
