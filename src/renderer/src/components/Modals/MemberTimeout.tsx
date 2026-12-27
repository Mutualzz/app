import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { type SpaceMember } from "@stores/objects/SpaceMember";
import { InputWithLabel } from "@components/InputWithLabel";
import { useModal } from "@contexts/Modal.context";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  member: SpaceMember;
}

const TIMEOUT_DURATIONS = [
  { key: "seconds60", seconds: 60 },
  { key: "minutes5", seconds: 300 },
  { key: "minutes10", seconds: 600 },
  { key: "hour1", seconds: 3600 },
  { key: "day1", seconds: 86400 },
  { key: "week1", seconds: 604800 }
] as const;

export const MemberTimeout = observer(({ member }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");

  const [durationSeconds, setDurationSeconds] = useState<number>(
    TIMEOUT_DURATIONS[0].seconds
  );
  const [reason, setReason] = useState("");
  const name = member.user?.displayName ?? member.user?.username ?? "";

  const durations = useMemo(
    () =>
      TIMEOUT_DURATIONS.map((duration) => ({
        seconds: duration.seconds,
        label: t(`moderation.timeoutDurations.${duration.key}`)
      })),
    [t]
  );

  const { mutate: timeOutMember, isPending: timingOut } = useMutation({
    mutationKey: ["member-timeout", member.spaceId, member.id],
    mutationFn: () =>
      member.updateTimeout(
        new Date(Date.now() + durationSeconds * 1000),
        reason
      ),
    onSuccess: () => {
      toast.success(t("moderation.timeoutSuccess", { name }));
      closeModal();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    }
  });

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      justifyContent="space-between"
      spacing={1.25}
    >
      <Stack direction="column" spacing={5}>
        <Typography level="h5" fontWeight="bold">
          {t("moderation.timeoutTitle", { name })}
        </Typography>
        <Typography level="body-sm" textColor="secondary">
          {t("moderation.timeoutBody", { name })}
        </Typography>
        <Stack direction="column" spacing={1.25}>
          <Typography fontWeight="bold">
            {t("moderation.timeoutDuration")}
          </Typography>
          <Stack direction="row" spacing={0.75} flexWrap="wrap">
            {durations.map((duration) => {
              const selected = durationSeconds === duration.seconds;
              return (
                <Button
                  key={duration.seconds}
                  size="sm"
                  variant={selected ? "solid" : "soft"}
                  color={selected ? "primary" : "neutral"}
                  aria-pressed={selected}
                  onClick={() => setDurationSeconds(duration.seconds)}
                >
                  {duration.label}
                </Button>
              );
            })}
          </Stack>
        </Stack>
        <InputWithLabel
          onChange={(event) => setReason(event.target.value)}
          value={reason}
          name="reason"
          label={t("moderation.reasonForTimeout")}
          type="text"
        />
      </Stack>
      <Stack direction="row" spacing={1.25}>
        <Button
          color="neutral"
          expand
          disabled={timingOut}
          onClick={() => closeModal()}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="danger"
          expand
          onClick={() => timeOutMember()}
          disabled={timingOut}
        >
          {t("actions.timeout")}
        </Button>
      </Stack>
    </Paper>
  );
});
