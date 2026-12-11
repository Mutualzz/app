import { BlockedMessagesNotice } from "@components/Message/BlockedMessagesNotice";
import { MessageDateSeparator } from "@components/Message/MessageDateSeparator";
import {
  MessageBase,
  MessageContent,
  MessageInfo
} from "@components/Message/MessageBase";
import { SystemMessage } from "@components/Message/SystemMessage";
import { useAppStore } from "@hooks/useStores";
import { MessageType } from "@mutualzz/types";
import { IconSlot } from "@mutualzz/ui-web";
import { ProhibitIcon } from "@phosphor-icons/react";
import type { MessageRow } from "@stores/Message.store";
import { Message as MessageObject } from "@stores/objects/Message";
import { shouldShowMessageAvatar } from "@utils/messageLayout";
import { observer } from "mobx-react-lite";
import { useLayoutEffect, useRef } from "react";
import { playSendFlight } from "@utils/sendFlight";
import { Message } from "./Message";

interface Props extends Omit<MessageRow, "key"> {
  rowKey: string;
  onToggleBlocked: (firstMessageId: string) => void;
}

export const MessageListRow = observer(
  ({
    rowKey,
    message,
    isGroupStart,
    showDateSeparator,
    blockedCount,
    isBlockedExpanded,
    onToggleBlocked
  }: Props) => {
    const app = useAppStore();
    const messageDisplay = app.settings?.messageDisplay ?? "default";
    const isReply = message.type === MessageType.Reply;
    const isUserMessage = isReply || message.type === MessageType.Default;
    const rowRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
      if (rowRef.current) playSendFlight(rowRef.current, rowKey);
    }, [rowKey]);

    return (
      <div
        ref={rowRef}
        data-row-key={rowKey}
        style={{
          display: "flow-root",
          height: "calc-size(auto, round(up, size, 1px))",
          boxSizing: "border-box",
          paddingTop: isGroupStart
            ? "var(--message-density-group-gap, 0.375rem)"
            : undefined
        }}
      >
        {showDateSeparator && <MessageDateSeparator date={message.createdAt} />}
        {blockedCount > 0 ? (
          <MessageBase header system>
            <MessageInfo>
              <IconSlot size={20}>
                <ProhibitIcon />
              </IconSlot>
            </MessageInfo>
            <MessageContent>
              <BlockedMessagesNotice
                count={blockedCount}
                isExpanded={isBlockedExpanded}
                onToggle={() => onToggleBlocked(message.id)}
              />
            </MessageContent>
          </MessageBase>
        ) : isUserMessage ? (
          <div
            id={`message-${message.id}`}
            data-message-id={message.id}
            tabIndex={-1}
            role="article"
            style={{ display: "flow-root" }}
          >
            <Message
              message={message}
              header={isGroupStart}
              showAvatar={shouldShowMessageAvatar(messageDisplay, isGroupStart)}
              compact={messageDisplay === "compact"}
              repliedMessage={
                isReply &&
                !message.isReplyBlocked &&
                message.repliedTo instanceof MessageObject
                  ? message.repliedTo
                  : undefined
              }
            />
          </div>
        ) : (
          <SystemMessage message={message} />
        )}
      </div>
    );
  }
);
