import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { GatewayInteractionModalCreatePayload } from "@mutualzz/types";
import { Button, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type FieldAnswer,
  isFieldReady,
  startingAnswers,
  toSubmission
} from "./botModalAnswers";
import { BotModalField } from "./BotModalField";

interface Props {
  payload: GatewayInteractionModalCreatePayload;
  onClose: () => void;
}

export const BotModal = observer(({ payload, onClose }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { fields, title } = payload.modal;
  const [answers, setAnswers] = useState(() => startingAnswers(fields));
  const [isSending, setIsSending] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const botName =
    app.users.get(payload.applicationId)?.displayName ?? t("unknown");

  const isReady = fields.every((field) =>
    isFieldReady(field, answers[field.customId])
  );

  const changeAnswer = (customId: string, answer: FieldAnswer) =>
    setAnswers((current) => ({ ...current, [customId]: answer }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isReady || isSending || isExpired) return;
    setIsSending(true);
    setError(null);

    try {
      const isAnswered = await app.interactions.submitModal(
        payload.id,
        toSubmission(fields, answers)
      );
      if (isAnswered) {
        onClose();
        return;
      }
      setIsExpired(true);
      setError(t("commands.noResponse", { name: botName }));
    } catch (caught) {
      setError(formatRestError(caught, t("unknownError")));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={12}
      css={{ width: "min(440px, calc(100vw - 32px))" }}
    >
      <form onSubmit={(event) => void submit(event)} css={{ width: "100%" }}>
        <Stack
          direction="column"
          spacing={2.5}
          p={5}
          css={{ maxHeight: "85vh", overflowY: "auto" }}
        >
          <Stack direction="column" spacing={0.5}>
            <Typography level="h6" fontWeight="bold">
              {title}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("components.modalNotice", { name: botName })}
            </Typography>
          </Stack>

          {fields.map((field, index) => (
            <BotModalField
              key={field.customId}
              field={field}
              channel={app.channels.get(payload.channelId)}
              autoFocus={index === 0}
              answer={answers[field.customId]}
              onChange={(answer) => changeAnswer(field.customId, answer)}
            />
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

          <Stack direction="row" spacing={1.25}>
            <Button color="neutral" expand onClick={onClose}>
              {tCommon("cancel")}
            </Button>
            <Button
              type="submit"
              color="primary"
              expand
              loading={isSending}
              disabled={!isReady || isExpired}
            >
              {t("components.submit")}
            </Button>
          </Stack>
        </Stack>
      </form>
    </Paper>
  );
});
