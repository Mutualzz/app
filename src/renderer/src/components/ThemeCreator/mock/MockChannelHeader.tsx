import { IconButton } from "@components/IconButton";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { resolveWallpaperDivider } from "@mutualzz/ui-core";
import {
  Divider,
  IconSlot,
  Input,
  Paper,
  Stack,
  Typography,
  useTheme,
  Box
} from "@mutualzz/ui-web";
import {
  HashIcon,
  MagnifyingGlassIcon,
  PushPinIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { MockPinnedPopout } from "./MockPinnedPopout";
import type { PreviewPerson } from "./usePreviewData";

const SEARCH_COLLAPSED_WIDTH = 160;

interface Props {
  embossed: boolean;
  channelName: string;
  topic: string;
  spaceName: string;
  pinnedAuthor: PreviewPerson;
}

export const MockChannelHeader = ({
  embossed,
  channelName,
  topic,
  spaceName,
  pinnedAuthor
}: Props) => {
  const { t: tChat } = useTranslation("chat");
  const { theme } = useTheme();

  return (
    <Paper
      variant={embossed ? "elevation" : "outlined"}
      elevation={embossed ? 5 : 0}
      p={2.5}
      height="100%"
      borderLeft="0 !important"
      borderRight="0 !important"
      borderTop="0 !important"
      maxHeight="2.95rem"
      position="relative"
      zIndex={2}
      direction="row"
      boxShadow="0 !important"
      alignItems="center"
      justifyContent="space-between"
      css={
        theme.backgroundImageUrl
          ? {
              background: "transparent",
              borderBottom: `1px solid ${resolveWallpaperDivider(theme)}`
            }
          : undefined
      }
    >
      <Stack
        direction="row"
        alignItems="center"
        flex={1}
        spacing={2}
        minWidth={0}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconSlot size={16}>
            <HashIcon />
          </IconSlot>
          <Typography level="label-sm" weight="bold">
            {channelName}
          </Typography>
        </Stack>
        <Stack flex="1 1 auto" direction="row" alignItems="center" minWidth={0}>
          <Divider
            style={{ margin: `0 ${theme.spacing(2)}` }}
            orientation="vertical"
          />
          <Box
            minWidth={0}
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
          >
            <MarkdownRenderer role="channel" value={topic} />
          </Box>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1.25} flexShrink={0}>
        <Stack position="relative">
          <IconButton>
            <PushPinIcon weight="fill" />
          </IconButton>
          <MockPinnedPopout person={pinnedAuthor} />
        </Stack>
        <IconButton color="success">
          <UsersIcon weight="fill" />
        </IconButton>
        <Input
          size="sm"
          width={SEARCH_COLLAPSED_WIDTH}
          endDecorator={<MagnifyingGlassIcon weight="bold" />}
          placeholder={tChat("search.placeholder", { space: spaceName })}
          value=""
          readOnly
        />
      </Stack>
    </Paper>
  );
};
