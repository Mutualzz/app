import { formatColor } from "@mutualzz/ui-core";
import type { Theme } from "@emotion/react";
import type { Channel } from "@stores/objects/Channel";

const SCROLL_RETRY_MS = 50;
const SCROLL_RETRY_ATTEMPTS = 40;

const highlightMessage = (element: HTMLElement, theme: Theme) => {
  element.animate(
    [
      {
        backgroundColor: formatColor(theme.colors.info, {
          alpha: 50,
          format: "hexa"
        })
      },
      { backgroundColor: "transparent" }
    ],
    { duration: 2000, easing: "ease-out" }
  );
};

export const jumpToChannelMessage = async (
  channel: Channel | null | undefined,
  messageId: string,
  theme: Theme,
  revealMessage: (messageId: string) => void
) => {
  if (!channel || !(await channel.messages.jumpTo(messageId))) return false;

  for (let attempt = 0; attempt < SCROLL_RETRY_ATTEMPTS; attempt++) {
    revealMessage(messageId);
    await new Promise((resolve) => setTimeout(resolve, SCROLL_RETRY_MS));

    const element = document.getElementById(`message-${messageId}`);
    if (!element) continue;

    element.scrollIntoView({ block: "center" });
    highlightMessage(element, theme);
    return true;
  }

  return false;
};
