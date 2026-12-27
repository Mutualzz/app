import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { useAppStore } from "@hooks/useStores";
import { type Snowflake } from "@mutualzz/types";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { type Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ReactEditor, useSlate } from "slate-react";

const MAX_CHANNELS = 8;

interface Props {
  search: string;
  onSelect: (channelId: Snowflake) => void;
  onClose: () => void;
}

const getMatchRank = (channel: Channel, search: string) => {
  const name = markdownToPlainText(channel.name).toLowerCase();
  if (name.startsWith(search)) return 0;
  return name.includes(search) ? 1 : 2;
};

export const ChannelPicker = observer(
  ({ search, onSelect, onClose }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const editor = useSlate();
    const { theme } = useTheme();
    const ref = useRef<HTMLDivElement>(null);
    const [selected, setSelected] = useState(0);
    const [position, setPosition] = useState<{
      top?: number;
      bottom?: number;
      left: number;
      width: number;
    } | null>(null);

    const space = app.channels.active?.space;
    const me = space?.members.me;
    const normalizedSearch = search.toLowerCase();

    const channels =
      space && me
        ? space.channels
            .filter(
              (channel) =>
                channel.canRedirect &&
                me.canViewChannel(channel) &&
                getMatchRank(channel, normalizedSearch) < 2
            )
            .sort(
              (first, second) =>
                getMatchRank(first, normalizedSearch) -
                getMatchRank(second, normalizedSearch)
            )
            .slice(0, MAX_CHANNELS)
        : [];

    const selectedIndex = Math.min(selected, channels.length - 1);

    useEffect(() => {
      const domSelection = window.getSelection();
      if (!domSelection || domSelection.rangeCount === 0) return;

      const caretRect = domSelection.getRangeAt(0).getBoundingClientRect();
      if (!caretRect.width && !caretRect.height) return;

      const editorRect = ReactEditor.toDOMNode(
        editor,
        editor
      ).getBoundingClientRect();

      const popupHeight = ref.current?.offsetHeight ?? 0;
      const spaceAbove = caretRect.top;
      const spaceBelow = window.innerHeight - caretRect.bottom;
      const gap = 20;

      const showAbove =
        spaceAbove >= popupHeight + gap || spaceAbove > spaceBelow;

      setPosition({
        ...(showAbove
          ? { bottom: window.innerHeight - caretRect.top + gap }
          : { top: caretRect.bottom + gap }),
        left: editorRect.left,
        width: editorRect.width
      });
    }, [editor, search, channels.length]);

    useEffect(() => {
      setSelected(0);
    }, [search]);

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (channels.length === 0) return;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          event.stopImmediatePropagation();
          setSelected(Math.min(selectedIndex + 1, channels.length - 1));
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          event.stopImmediatePropagation();
          setSelected(Math.max(selectedIndex - 1, 0));
        } else if (
          (event.key === "Enter" && !event.shiftKey) ||
          event.key === "Tab"
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
          onSelect(channels[selectedIndex].id);
        } else if (event.key === "Escape") {
          event.stopImmediatePropagation();
          onClose();
        }
      };

      window.addEventListener("keydown", onKeyDown, true);
      return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [channels, selectedIndex, onSelect, onClose]);

    if (channels.length === 0) return null;

    return (
      <Paper
        ref={ref}
        display="block"
        css={{
          position: "fixed",
          ...(position ?? { top: -9999, left: 0, width: 0 })
        }}
        borderRadius={8}
        zIndex={theme.zIndex.tooltip}
        py={2}
        px={2}
        elevation={app.settings?.preferEmbossed ? 3 : 1}
        variant="elevation"
      >
        <Typography
          textColor="secondary"
          fontFamily="monospace"
          level="body-xs"
          mb={2.5}
        >
          {search.length === 0
            ? t("mentions.channels")
            : t("mentions.channelsMatching", { query: search })}
        </Typography>
        {channels.map((channel, index) => (
          <Paper
            key={channel.id}
            onMouseDown={(event) => {
              event.preventDefault();
              onSelect(channel.id);
            }}
            spacing={1.25}
            py={2}
            px={1.25}
            alignItems="center"
            borderRadius={8}
            elevation={selectedIndex === index ? 3 : 1}
            justifyContent="space-between"
            css={{
              cursor: "pointer",
              "&:hover": {
                background: dynamicElevation(theme.colors.surface, 5)
              }
            }}
            boxShadow="none !important"
          >
            <Stack spacing={1.25} alignItems="center">
              <ChannelEntityIcon channel={channel} />
              <Typography level="body-sm" fontWeight={600}>
                <ChannelName name={channel.name} spaceId={channel.spaceId} />
              </Typography>
            </Stack>
            {channel.parent?.name && (
              <Typography level="body-xs" textColor="secondary">
                <ChannelName
                  name={channel.parent.name}
                  spaceId={channel.spaceId}
                />
              </Typography>
            )}
          </Paper>
        ))}
      </Paper>
    );
  }
);
