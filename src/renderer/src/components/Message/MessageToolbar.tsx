import { EmojiPicker } from "@components/Expression/EmojiPicker";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useRecentEmojis } from "@hooks/useRecentEmojis";
import { Portal, Stack, useTheme } from "@mutualzz/ui-web";
import { Message } from "@stores/objects/Message";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { type QueuedMessage } from "@stores/objects/QueuedMessage";
import {
  ArrowBendUpLeftIcon,
  ChatsCircleIcon,
  PencilSimpleIcon,
  TrashIcon
} from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji } from "@utils/emojis/emojiPickerData";
import type { SkinTone } from "@utils/emojis/emojiSprite";
import {
  expressionToReactionEmoji,
  pickerEmojiToReactionEmoji
} from "@mutualzz/client";
import { Tooltip } from "../Tooltip";
import { MessageReactionToolbar } from "./MessageReactionToolbar";
import { useTranslation } from "react-i18next";
import { useMessageThreadAction } from "@hooks/useMessageThreadAction";

interface Props extends PropsWithChildren {
  message: Message | QueuedMessage;
  header?: boolean;
  disabled?: boolean;
}

interface ToolbarContentProps extends Props {
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  toolbarRef: RefObject<HTMLDivElement | null>;
  onReplyClick: (message: Message) => void;
}

const ThreadToolbarButton = observer(({ message }: { message: Message }) => {
  const threadAction = useMessageThreadAction(message);
  if (!threadAction) return null;
  return (
    <Tooltip offset={16} content={threadAction.label}>
      <IconButton
        onClick={threadAction.run}
        variant="plain"
        size="sm"
        aria-label={threadAction.label}
      >
        <ChatsCircleIcon weight="fill" />
      </IconButton>
    </Tooltip>
  );
});

const ToolbarContent = observer(
  ({
    message,
    pickerOpen,
    onPickerOpenChange,
    triggerRef,
    toolbarRef,
    onReplyClick
  }: ToolbarContentProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");

    const { mutateAsync: deleteMessage } = useMutation({
      mutationKey: ["delete-message", message.id],
      mutationFn: (): any => message.delete()
    });
    const confirmDelete = useConfirmDelete();

    const me = message.space?.members.me;

    const hideSwitcher = () => {
      if (!app.memberListVisible) {
        app.setHideSwitcher(true);
      }
    };

    const showSwitcher = () => {
      if (!app.memberListVisible) {
        app.setHideSwitcher(false);
      }
    };

    const isSent = message instanceof Message;

    const canReact =
      isSent &&
      (!message.space
        ? true
        : !!me?.hasPermission("AddReactions", message.channel));

    return (
      <Paper
        ref={toolbarRef}
        onMouseEnter={hideSwitcher}
        onMouseLeave={showSwitcher}
        p={2}
        borderRadius={10}
        surfaceRole={theme.backgroundImageUrl ? "popout" : "toolbar"}
        elevation={app.settings?.preferEmbossed ? 5 : 2}
      >
        <Stack direction="row" alignItems="center" spacing={1.25}>
          {isSent && canReact && (
            <MessageReactionToolbar
              message={message}
              pickerOpen={pickerOpen}
              onPickerOpenChange={onPickerOpenChange}
              triggerRef={triggerRef}
            />
          )}
          {message.author?.id !== app.account?.id && isSent && (
            <Tooltip offset={16} content={t("actions.reply")}>
              <IconButton
                onClick={() => onReplyClick(message)}
                variant="plain"
                size="sm"
              >
                <ArrowBendUpLeftIcon weight="fill" />
              </IconButton>
            </Tooltip>
          )}
          {isSent && <ThreadToolbarButton message={message} />}
          {message.author?.id === app.account?.id && isSent && (
            <Tooltip offset={16} content={t("actions.edit")}>
              <IconButton
                onClick={() => message.setEditing(true)}
                variant="plain"
                size="sm"
              >
                <PencilSimpleIcon weight="fill" />
              </IconButton>
            </Tooltip>
          )}
          {(message.author?.id === app.account?.id ||
            (isSent && message.isFromMyApp) ||
            me?.hasPermission("ManageMessages", message.channel)) && (
            <Tooltip offset={16} content={t("actions.delete")}>
              <IconButton
                color="danger"
                variant="plain"
                size="sm"
                onClick={(event) =>
                  confirmDelete({
                    event,
                    modalId: `delete-message-${message.id}`,
                    title: t("actions.deleteMessage"),
                    description: t("message.deleteConfirm"),
                    onConfirm: () => deleteMessage()
                  })
                }
              >
                <TrashIcon weight="fill" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Paper>
    );
  }
);

export const MessageToolbar = observer(
  ({ message, header, disabled = false, children }: Props) => {
    const app = useAppStore();
    const [hoverOpen, setHoverOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<"emoji" | "gifs" | "stickers">(
      "emoji"
    );
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLButtonElement>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    const { addRecentStandard, addRecentCustom } = useRecentEmojis();
    const openedFromKeyboardRef = useRef(false);

    const isSent = message instanceof Message;
    const pickerRequested = app.reactionPickerMessageId === message.id;

    useEffect(() => {
      if (!pickerRequested || !isSent) return;

      app.clearReactionPickerRequest();
      openedFromKeyboardRef.current = true;
      setPickerOpen(true);
    }, [app, pickerRequested, isSent]);

    useEffect(() => {
      if (!pickerOpen || !openedFromKeyboardRef.current) return;

      const frame = requestAnimationFrame(() => {
        pickerRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }, [pickerOpen]);

    const closePicker = () => {
      setPickerOpen(false);
      if (!openedFromKeyboardRef.current) return;

      openedFromKeyboardRef.current = false;
      document
        .getElementById(`message-${message.id}`)
        ?.focus({ preventScroll: true });
    };

    useEffect(() => {
      if (!pickerOpen) return;

      const anchor =
        triggerRef.current ?? document.getElementById(`message-${message.id}`);
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const pickerHeight = 500;
      const pickerWidth = 500;
      const anchorRight = triggerRef.current ? rect.left + 28 : rect.right - 16;

      let top = rect.top - pickerHeight - 8;
      let left = anchorRight - pickerWidth;

      if (top < 8) top = rect.bottom + 8;
      if (left < 8) left = 8;
      if (left + pickerWidth > window.innerWidth - 8) {
        left = window.innerWidth - pickerWidth - 8;
      }

      setPosition({ top, left });
    }, [pickerOpen, message.id]);

    useEffect(() => {
      if (!pickerOpen) return;

      const handleMouseDown = (event: MouseEvent) => {
        const target = event.target as Node;
        if (
          pickerRef.current?.contains(target) ||
          triggerRef.current?.contains(target) ||
          toolbarRef.current?.contains(target)
        ) {
          return;
        }

        openedFromKeyboardRef.current = false;
        setPickerOpen(false);
      };

      document.addEventListener("mousedown", handleMouseDown);
      return () => document.removeEventListener("mousedown", handleMouseDown);
    }, [pickerOpen]);

    const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
      if (!isSent) return;

      addRecentStandard(emoji.unified, skinTone);
      void message.toggleReaction(pickerEmojiToReactionEmoji(emoji, skinTone));
      closePicker();
    };

    const handleSelectCustomEmoji = (emoji: Expression) => {
      if (!isSent) return;

      addRecentCustom(emoji.id, emoji.name, emoji.url, emoji.animated);
      void message.toggleReaction(expressionToReactionEmoji(emoji));
      closePicker();
    };

    if (message instanceof Message && message.editing) return children;

    return (
      <>
        <Tooltip
          unstyled
          placement="top-end"
          content={
            <ToolbarContent
              message={message}
              header={header}
              pickerOpen={pickerOpen}
              onPickerOpenChange={setPickerOpen}
              triggerRef={triggerRef}
              toolbarRef={toolbarRef}
              onReplyClick={(replyTarget) => app.setReplyingTo(replyTarget)}
            />
          }
          offset={{ mainAxis: header ? -4 : -24, crossAxis: -20 }}
          shift={{ padding: 8 }}
          disableHoverListener={pickerOpen || disabled}
          open={!disabled && (hoverOpen || pickerOpen)}
          onHover={setHoverOpen}
          leaveDelay={pickerOpen ? 0 : 100}
        >
          {children}
        </Tooltip>

        {pickerOpen && isSent && (
          <Portal>
            <div
              ref={pickerRef}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.stopPropagation();
                closePicker();
              }}
              style={{
                position: "fixed",
                top: position.top,
                left: position.left,
                zIndex: 1400
              }}
            >
              <EmojiPicker
                pickerRef={pickerRef as any}
                onSelectEmoji={handleSelectEmoji}
                onSelectCustomEmoji={handleSelectCustomEmoji}
                disableGif
                disableStickers
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            </div>
          </Portal>
        )}
      </>
    );
  }
);
