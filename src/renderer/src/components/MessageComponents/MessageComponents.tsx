import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { formatRestError } from "@mutualzz/client";
import { type APIMessageComponent, ComponentType } from "@mutualzz/types";
import { useAppStore } from "@hooks/useStores";
import type { Message } from "@stores/objects/Message";
import { missingAuthorKey } from "@utils/missingAuthor";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageButton } from "./MessageButton";
import { emojiToValue } from "./EmojiField";
import { MessageDatePicker } from "./MessageDatePicker";
import { MessageEmojiPicker } from "./MessageEmojiPicker";
import { MessageOverflowMenu } from "./MessageOverflowMenu";
import { SelectMenu } from "./SelectMenu";

interface Props {
  message: Message;
}

export const MessageComponents = observer(({ message }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const interact = async (customId: string, values?: string[]) => {
    setPendingId(customId);
    setError(null);

    try {
      const isAnswered = await app.interactions.interactWithComponent(
        message,
        customId,
        values
      );
      if (!isAnswered)
        setError(
          t("commands.noResponse", {
            name:
              message.member?.displayName ??
              message.author?.displayName ??
              t(missingAuthorKey(message))
          })
        );
      return isAnswered;
    } catch (caught) {
      setError(formatRestError(caught, t("unknownError")));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  const renderComponent = (component: APIMessageComponent, index: number) => {
    const isBusy = pendingId !== null;

    if (component.type === ComponentType.OverflowMenu)
      return (
        <MessageOverflowMenu
          key={index}
          menu={component}
          isBusy={isBusy}
          pendingId={pendingId}
          onClick={(customId) => void interact(customId)}
        />
      );
    if (component.type === ComponentType.Button)
      return (
        <MessageButton
          key={index}
          button={component}
          isBusy={isBusy}
          isPending={
            "customId" in component && component.customId === pendingId
          }
          onClick={(customId) => void interact(customId)}
        />
      );

    const { customId } = component;
    const isPending = customId === pendingId;

    switch (component.type) {
      case ComponentType.DatePicker:
        return (
          <MessageDatePicker
            key={`${customId}-${component.value}`}
            picker={component}
            isBusy={isBusy}
            isPending={isPending}
            onPick={(value) => interact(customId, [value])}
          />
        );
      case ComponentType.EmojiPicker:
        return (
          <MessageEmojiPicker
            key={`${customId}-${component.emoji && emojiToValue(component.emoji)}`}
            picker={component}
            channel={message.channel}
            isBusy={isBusy}
            isPending={isPending}
            onPick={(value) => interact(customId, [value])}
          />
        );
      default:
        return (
          <SelectMenu
            key={`${customId}-${component.defaultValues?.join()}`}
            menu={{
              ...component,
              defaultValues: component.defaultValues ?? []
            }}
            channel={message.channel}
            disabled={component.disabled || isBusy}
            loading={isPending}
            onPick={(values) => interact(customId, values)}
          />
        );
    }
  };

  return (
    <Stack
      direction="column"
      spacing={1.5}
      pt={0.5}
      pb={0.25}
      maxWidth="100%"
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {message.components.map((row, index) => (
        <Stack key={index} direction="row" flexWrap="wrap" spacing={1.5}>
          {row.map(renderComponent)}
        </Stack>
      ))}
      {error && (
        <Typography
          role="alert"
          level="body-sm"
          textColor={theme.colors.danger}
        >
          {error}
        </Typography>
      )}
    </Stack>
  );
});
