import { MessageReactionPill } from "@components/Message/MessageReactionPill";
import { Stack } from "@mutualzz/ui-web";
import { type Message } from "@stores/objects/Message";
import { observer } from "mobx-react-lite";

interface Props {
  message: Message;
}

export const MessageReactions = observer(({ message }: Props) => {
  if (message.editing || message.reactions.length === 0) return null;

  return (
    <Stack direction="row" spacing={0.75} flexWrap="wrap" mt={1.5}>
      {message.reactions.map((reaction) => (
        <MessageReactionPill
          key={
            reaction.emoji.type === "unicode"
              ? reaction.emoji.value
              : reaction.emoji.expression.id
          }
          message={message}
          reaction={reaction}
        />
      ))}
    </Stack>
  );
});
