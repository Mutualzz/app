import { ContextMenu } from "@components/ContextMenu";
import { ContextItem } from "@components/ContextItem";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { ReminderSubmenu } from "./ReminderSubmenu";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { useModal } from "@contexts/Modal.context";
import { useRecentEmojis } from "@renderer/hooks/useRecentEmojis";
import { useAppStore } from "@hooks/useStores";
import { Divider, Stack } from "@mutualzz/ui-web";
import { styled } from "@mutualzz/ui-core";
import { type Message } from "@stores/objects/Message";
import { getSpriteStyle } from "@utils/emojis/emojiSprite";
import { getQuickReactionItems } from "@utils/quickReactionEmojis";
import {
  ArrowBendUpLeftIcon,
  BookmarkSimpleIcon,
  CopyIcon,
  FlagIcon,
  LinkIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { isElectron } from "@renderer/utils";
import { useTranslation } from "react-i18next";
import { buildMessageUrl } from "@utils/appUrl";
import { isChannelPinnedMessage } from "@mutualzz/client";

const EMOJI_SIZE = 24;

const QuickEmojiButton = styled("button")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 36,
  height: 36,
  padding: 0,
  border: "none",
  borderRadius: 8,
  background: "transparent",
  cursor: "pointer",
  flexShrink: 0,
  transition: "background 120ms ease",

  "&:hover": {
    background: theme.colors.surface
  }
}));

const CustomEmojiImg = styled("img")({
  width: EMOJI_SIZE,
  height: EMOJI_SIZE,
  objectFit: "contain",
  borderRadius: 4
});

interface Props {
  message: Message;
}

export const MessageContextMenu = observer(({ message }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { clearMenu } = useMenu();
  const { openModal } = useModal();
  const { recents, addRecentStandard, addRecentCustom } = useRecentEmojis();
  const quickItems = getQuickReactionItems(app, recents, 4);

  const me = message.space?.members.me;
  const canEdit = message.isMine;
  const canDelete = message.canDelete;
  const canReport = !message.isMine;
  const isBookmarked = app.bookmarks.has(message.id);
  const canPin = message.canPin;

  const canReact = !message.space
    ? true
    : !!me?.hasPermission("AddReactions", message.channel);

  const { mutate: deleteMessage } = useMutation({
    mutationKey: ["delete-message", message.id],
    mutationFn: (): any => message.delete()
  });

  const handleQuickReaction = (item: (typeof quickItems)[number]) => {
    if (item.kind === "standard") {
      addRecentStandard(item.emoji.unified, item.skinTone);
    } else {
      addRecentCustom(
        item.expression.id,
        item.expression.name,
        item.expression.url,
        item.expression.animated
      );
    }

    message.toggleReaction(item.toReaction());
    clearMenu();
  };

  if (isChannelPinnedMessage(message)) {
    return (
      <ContextMenu
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        id={generateMenuIDs.message(message.channelId, message.id)}
        key={message.id}
      >
        {canDelete && (
          <ContextItem
            color="danger"
            onClick={() => {
              deleteMessage();
              clearMenu();
            }}
            endDecorator={<TrashIcon weight="fill" />}
          >
            {t("actions.deleteMessage")}
          </ContextItem>
        )}
      </ContextMenu>
    );
  }

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={generateMenuIDs.message(message.channelId, message.id)}
      key={message.id}
    >
      {quickItems.length > 0 && canReact && (
        <>
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.5}
            px={1}
            py={0.75}
            justifyContent="center"
          >
            {quickItems.map((item) => (
              <QuickEmojiButton
                key={item.key}
                type="button"
                onClick={() => handleQuickReaction(item)}
                aria-label={t("actions.reactWith", { emoji: item.title })}
                title={`:${item.title}:`}
              >
                {item.kind === "standard" ? (
                  <span
                    style={getSpriteStyle(item.sheetX, item.sheetY, EMOJI_SIZE)}
                    aria-hidden
                  />
                ) : (
                  <CustomEmojiImg
                    src={item.expression.url}
                    alt={item.title}
                    draggable={false}
                  />
                )}
              </QuickEmojiButton>
            ))}
          </Stack>
          {(canEdit || canDelete) && (
            <Divider
              css={{
                opacity: 0.5
              }}
            />
          )}
        </>
      )}

      <ContextItem
        endDecorator={<ArrowBendUpLeftIcon weight="fill" />}
        onClick={() => {
          app.setReplyingTo(message);
          clearMenu();
        }}
      >
        {t("actions.reply")}
      </ContextItem>

      <Divider orientation="horizontal" css={{ opacity: 0.5 }} />

      {message.content && (
        <ContextItem
          endDecorator={<CopyIcon weight="fill" />}
          onClick={() => {
            if (isElectron) window.api.clipboard.write(message.content!);
            else navigator.clipboard.writeText(message.content!);
            clearMenu();
          }}
        >
          {t("actions.copyText")}
        </ContextItem>
      )}

      {!message.flags.has("Ephemeral") && (
        <ContextItem
          endDecorator={<LinkIcon weight="fill" />}
          onClick={() => {
            const url = buildMessageUrl(
              message.channel?.spaceId ?? message.spaceId,
              message.channelId,
              message.id
            );
            if (isElectron) window.api.clipboard.write(url);
            else navigator.clipboard.writeText(url);
            clearMenu();
          }}
        >
          {t("actions.copyMessageLink")}
        </ContextItem>
      )}

      {canEdit && (
        <ContextItem
          onClick={() => {
            message.setEditing(true);
            clearMenu();
          }}
          endDecorator={<PencilSimpleIcon weight="fill" />}
        >
          {t("actions.editMessage")}
        </ContextItem>
      )}

      {canPin && (
        <ContextItem
          onClick={() => {
            void message.togglePinned();
            clearMenu();
          }}
          endDecorator={
            message.pinned ? (
              <PushPinSlashIcon weight="fill" />
            ) : (
              <PushPinIcon weight="fill" />
            )
          }
        >
          {message.pinned ? t("actions.unpinMessage") : t("actions.pinMessage")}
        </ContextItem>
      )}

      <ContextItem
        onClick={() => {
          void app.bookmarks.toggle(message.id);
          clearMenu();
        }}
        endDecorator={
          <BookmarkSimpleIcon weight={isBookmarked ? "fill" : "regular"} />
        }
      >
        {isBookmarked ? t("actions.removeBookmark") : t("actions.bookmark")}
      </ContextItem>

      <ReminderSubmenu messageId={message.id} />

      {canDelete && (
        <ContextItem
          color="danger"
          onClick={() => {
            deleteMessage();
            clearMenu();
          }}
          endDecorator={<TrashIcon weight="fill" />}
        >
          {t("actions.deleteMessage")}
        </ContextItem>
      )}

      {canReport && (
        <ContextItem
          color="danger"
          onClick={() => {
            openModal(
              `report-message-${message.id}`,
              <ReportContentModal
                targetType="message"
                targetId={message.id}
                contentLabel={t("report.thisMessage")}
                modalId={`report-message-${message.id}`}
              />
            );
            clearMenu();
          }}
          endDecorator={<FlagIcon weight="fill" />}
        >
          {t("actions.reportMessage")}
        </ContextItem>
      )}
    </ContextMenu>
  );
});
