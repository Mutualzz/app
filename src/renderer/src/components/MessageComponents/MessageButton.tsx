import { useOpenExternalLink } from "@components/Link";
import { type APIButton, ButtonStyle } from "@mutualzz/types";
import type { Color } from "@mutualzz/ui-core";
import { Button } from "@mutualzz/ui-web";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { ComponentEmoji } from "./ComponentEmoji";

const BUTTON_COLORS: Record<ButtonStyle, Color> = {
  [ButtonStyle.Primary]: "primary",
  [ButtonStyle.Secondary]: "neutral",
  [ButtonStyle.Success]: "success",
  [ButtonStyle.Danger]: "danger",
  [ButtonStyle.Link]: "neutral"
};

interface Props {
  button: APIButton;
  isBusy: boolean;
  isPending: boolean;
  onClick: (customId: string) => void;
}

export const MessageButton = ({
  button,
  isBusy,
  isPending,
  onClick
}: Props) => {
  const openLink = useOpenExternalLink();
  const { emoji, label } = button;
  const shared = {
    size: "sm",
    color: BUTTON_COLORS[button.style],
    startDecorator:
      emoji && label ? <ComponentEmoji emoji={emoji} /> : undefined,
    "aria-label": label ?? emoji?.name
  } as const;
  const content = label ?? (emoji && <ComponentEmoji emoji={emoji} />);

  if (button.style === ButtonStyle.Link)
    return (
      <Button
        {...shared}
        role="link"
        disabled={button.disabled}
        endDecorator={<ArrowSquareOutIcon />}
        onClick={() => openLink(new URL(button.url))}
      >
        {content}
      </Button>
    );

  return (
    <Button
      {...shared}
      loading={isPending}
      disabled={button.disabled || isBusy}
      onClick={() => onClick(button.customId)}
    >
      {content}
    </Button>
  );
};
