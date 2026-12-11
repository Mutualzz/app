import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Paper } from "@components/Paper";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import {
  ButtonGroup,
  Divider,
  IconSlot,
  Stack,
  Typography,
  Box,
  useTheme
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useNavigate } from "@tanstack/react-router";
import { ChatCircleIcon, XIcon } from "@phosphor-icons/react";

interface Props {
  channel: Channel;
}

export const VoiceChannelHeader = observer(({ channel }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { theme } = useTheme();

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 0}
      p={2.5}
      height="100%"
      borderLeft="0 !important"
      borderRight="0 !important"
      borderTop="0 !important"
      maxHeight="2.95rem"
      direction="row"
      boxShadow="0 !important"
      alignItems="center"
      justifyContent="space-between"
    >
      <Stack
        direction="row"
        alignItems="center"
        flex={1}
        spacing={1.25}
        minWidth={0}
      >
        <IconSlot size={16}>
          <ChatCircleIcon weight="bold" />
        </IconSlot>
        <Typography
          level="label-sm"
          weight="bold"
          minWidth={0}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {channel?.name && (
            <MarkdownRenderer
              role="label"
              textColor="inherit"
              value={channel.name}
              spaceId={channel.spaceId}
            />
          )}
        </Typography>
        <Stack flex="1 1 auto" direction="row" alignItems="center" minWidth={0}>
          {channel.topic && (
            <>
              <Divider
                style={{
                  margin: `0 ${theme.spacing(2)}`
                }}
                orientation="vertical"
              />
              <Box
                minWidth={0}
                overflow="hidden"
                whiteSpace="nowrap"
                textOverflow="ellipsis"
              >
                <MarkdownRenderer
                  role="channel"
                  level="label-sm"
                  textColor="muted"
                  value={channel.topic}
                  spaceId={channel.spaceId}
                />
              </Box>
            </>
          )}
        </Stack>
      </Stack>
      <Stack direction="row" alignItems="center" spacing={1}>
        <ButtonGroup variant="plain" spacing={10}>
          <IconButton
            size="sm"
            onClick={() =>
              navigate({
                to: "/spaces/$spaceId/$channelId",
                params: {
                  spaceId: channel.spaceId as string,
                  channelId: channel.id
                }
              })
            }
          >
            <XIcon />
          </IconButton>
        </ButtonGroup>
      </Stack>
    </Paper>
  );
});
