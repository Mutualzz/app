import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import {
  Divider,
  IconSlot,
  Stack,
  Typography,
  useTheme,
  Box
} from "@mutualzz/ui-web";
import { resolveWallpaperDivider } from "@mutualzz/ui-core";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { ChannelPinnedPopover } from "@components/Channel/ChannelPinnedPopover";
import { ThreadsPopover } from "@components/Thread/ThreadsPopover";
import { ChannelSearchPanel } from "@components/Channel/ChannelSearchPanel";
import { IconButton } from "../IconButton";
import {
  CaretRightIcon,
  ChatsCircleIcon,
  ChatTeardropTextIcon,
  ChatsTeardropIcon,
  HashIcon,
  LockKeyIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { Tooltip } from "@components/Tooltip";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useTranslation } from "react-i18next";

interface Props {
  channel?: Channel | null;
  searchExpanded: boolean;
  searchDraft: string;
  searchSubmitted: boolean;
  onSearchExpand: () => void;
  onSearchDraftChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSearchClose: () => void;
}

export const TextChannelHeader = observer(
  ({
    channel,
    searchExpanded,
    searchDraft,
    searchSubmitted,
    onSearchExpand,
    onSearchDraftChange,
    onSearchSubmit,
    onSearchClose
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const navigate = useNavigate();
    const parent = channel?.isThread ? channel.parent : null;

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
          <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
            {parent && channel?.spaceId && (
              <>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  flexShrink={0}
                  css={{ cursor: "pointer" }}
                  onClick={() =>
                    navigate({
                      to: "/spaces/$spaceId/$channelId",
                      params: {
                        spaceId: channel.spaceId!,
                        channelId: parent.id
                      }
                    })
                  }
                >
                  <IconSlot size={16}>
                    {parent.isForum ? (
                      <ChatsTeardropIcon weight="fill" />
                    ) : (
                      <HashIcon />
                    )}
                  </IconSlot>
                  <Typography
                    level="label-sm"
                    weight="bold"
                    textColor="secondary"
                    whiteSpace="nowrap"
                  >
                    <MarkdownRenderer
                      role="label"
                      textColor="inherit"
                      value={parent.name ?? ""}
                      spaceId={channel.spaceId}
                    />
                  </Typography>
                </Stack>
                <IconSlot size={12} css={{ opacity: 0.6 }}>
                  <CaretRightIcon weight="bold" />
                </IconSlot>
              </>
            )}
            <IconSlot size={16}>
              {channel?.isPrivateThread ? (
                <LockKeyIcon weight="fill" />
              ) : channel?.isForumPost ? (
                <ChatTeardropTextIcon weight="fill" />
              ) : channel?.isThread ? (
                <ChatsCircleIcon weight="fill" />
              ) : channel?.isForum ? (
                <ChatsTeardropIcon weight="fill" />
              ) : (
                <HashIcon />
              )}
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
          </Stack>
          <Stack
            flex="1 1 auto"
            direction="row"
            alignItems="center"
            minWidth={0}
          >
            {channel?.topic && (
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
                    value={channel.topic}
                    spaceId={channel.spaceId}
                  />
                </Box>
              </>
            )}
          </Stack>
        </Stack>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.25}
          flexShrink={0}
        >
          {channel && (
            <>
              {channel.isTextChannel && channel.spaceId && (
                <Tooltip content={t("threads.title")}>
                  <ThreadsPopover channel={channel} />
                </Tooltip>
              )}
              {!channel.isForum && (
                <Tooltip content={t("header.pins")}>
                  <ChannelPinnedPopover channel={channel} />
                </Tooltip>
              )}
              <Tooltip
                content={
                  app.memberListVisible
                    ? t("header.memberList.hide")
                    : t("header.memberList.show")
                }
                placement="bottom"
              >
                <IconButton
                  color={app.memberListVisible ? "success" : undefined}
                  onClick={() => app.toggleMemberList()}
                >
                  <UsersIcon weight="fill" />
                </IconButton>
              </Tooltip>
              {!channel.isForum && (
                <ChannelSearchPanel
                  spaceName={channel.space?.name ?? t("unknownSpace")}
                  expanded={searchExpanded}
                  draft={searchDraft}
                  submitted={searchSubmitted}
                  channel={channel}
                  space={channel.space}
                  onExpand={onSearchExpand}
                  onDraftChange={onSearchDraftChange}
                  onSubmit={onSearchSubmit}
                  onClose={onSearchClose}
                />
              )}
            </>
          )}
        </Stack>
      </Paper>
    );
  }
);
