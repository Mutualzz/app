import { Button } from "@components/Button";
import { Stack, Textarea } from "@mutualzz/ui-web";
import { PaperPlaneRightIcon } from "@phosphor-icons/react";
import { TICKET_MESSAGE_MAX_LENGTH } from "./supportTickets";
import { ticketDividerLine } from "./TicketSplitView";

interface Props {
  value: string;
  sending: boolean;
  placeholder: string;
  sendLabel: string;
  sendingLabel: string;
  onChange: (value: string) => void;
  onSend: (message: string) => void;
}

export const TicketReplyBox = ({
  value,
  sending,
  placeholder,
  sendLabel,
  sendingLabel,
  onChange,
  onSend
}: Props) => {
  const message = value.trim();

  return (
    <Stack
      direction="row"
      alignItems="flex-end"
      flexShrink={0}
      gap={2.5}
      p={3.5}
      css={{ borderTop: ticketDividerLine }}
    >
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={TICKET_MESSAGE_MAX_LENGTH}
        disabled={sending}
        minRows={1}
        maxRows={8}
      />
      <Button
        color="primary"
        disabled={sending || !message}
        startDecorator={<PaperPlaneRightIcon weight="fill" />}
        onClick={() => onSend(message)}
        css={{ flexShrink: 0 }}
      >
        {sending ? sendingLabel : sendLabel}
      </Button>
    </Stack>
  );
};
