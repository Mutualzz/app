import { ForumEmojiPicker } from "@components/Forum/ForumEmojiPicker";
import { useAppStore } from "@hooks/useStores";
import type { APIComponentEmoji } from "@mutualzz/types";
import { Button } from "@mutualzz/ui-web";
import { SmileyIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { canUseCustomEmoji } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ComponentEmoji } from "./ComponentEmoji";

interface Props {
  emoji: APIComponentEmoji | null;
  channel: Channel | null | undefined;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  loading?: boolean;
  onPick: (emoji: APIComponentEmoji) => void;
}

export const emojiToValue = (emoji: APIComponentEmoji) =>
  emoji.id ?? emoji.name;

export const EmojiField = observer(
  ({
    emoji,
    channel,
    placeholder,
    label,
    disabled,
    loading,
    onPick
  }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const text = placeholder ?? t("components.pickEmoji");

    return (
      <ForumEmojiPicker
        label={label ?? text}
        value={null}
        customEmojiFilter={(expression) =>
          !!app.account &&
          canUseCustomEmoji(
            app.account.id,
            expression,
            channel?.space?.members.me,
            channel
          )
        }
        trigger={
          <Button
            type="button"
            size="sm"
            variant="outlined"
            color="neutral"
            aria-label={label ?? text}
            loading={loading}
            disabled={disabled}
            startDecorator={
              emoji ? <ComponentEmoji emoji={emoji} /> : <SmileyIcon />
            }
          >
            {text}
          </Button>
        }
        onChange={({ emojiId, emojiName }) =>
          onPick(
            emojiId
              ? {
                  id: emojiId,
                  name: app.expressions.get(emojiId)?.name ?? ""
                }
              : { name: emojiName ?? "" }
          )
        }
      />
    );
  }
);
