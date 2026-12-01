import { SettingsCard } from "@components/Settings/SettingsCard";
import { useAppStore } from "@hooks/useStores";
import { canSpaceUseVanity } from "@mutualzz/bitfield";
import { Button, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  spaceVanityQueryKey,
  useSpaceVanity
} from "@components/SpaceSettings/pages/people/useSpaceVanity";

interface Props {
  space: Space;
}

const PITCH_MIN_LENGTH = 20;
const PITCH_MAX_LENGTH = 1000;

export const SpacePartnerSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("space");
  const [pitch, setPitch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { data } = useSpaceVanity(space);

  const { mutate: submit, isPending } = useMutation({
    mutationKey: ["space-partner-apply", space.id],
    mutationFn: async () => {
      const ack = await app.gateway.submitPartnerApplication(
        space.id,
        pitch.trim()
      );
      if (!ack.ok) throw new Error(ack.message);
    },
    onSuccess: () => {
      setPitch("");
      setError(null);
      toast.success(t("partner.submitted"));
      queryClient.invalidateQueries({
        queryKey: spaceVanityQueryKey(space.id)
      });
    },
    onError: (exception) =>
      setError(exception.message || t("profile.genericError"))
  });

  if (canSpaceUseVanity(space.flags.toBigInt()))
    return (
      <SettingsCard
        title={t("nav.pages.partner")}
        description={t("partner.active")}
      />
    );

  if (!data) return null;

  const { application, canReapplyAt } = data;
  const pending = application?.status === "pending";
  const rejected = application?.status === "rejected";
  const canApply =
    !pending && (!canReapplyAt || dayjs().isAfter(dayjs(canReapplyAt)));

  return (
    <SettingsCard
      title={t("partner.title")}
      description={pending ? t("partner.pending") : t("partner.description")}
    >
      {rejected && (
        <Stack direction="column" spacing={0.5}>
          <Typography level="body-sm">
            {canApply
              ? t("partner.rejected")
              : t("partner.rejectedUntil", {
                  date: dayjs(canReapplyAt).format("MMM D, YYYY")
                })}
          </Typography>
          {application.staffResponse && (
            <Typography level="body-sm" textColor="muted">
              {t("partner.response", { text: application.staffResponse })}
            </Typography>
          )}
        </Stack>
      )}

      {canApply && (
        <Stack direction="column" spacing={1.5}>
          <Textarea
            value={pitch}
            rows={4}
            maxLength={PITCH_MAX_LENGTH}
            disabled={isPending}
            aria-label={t("partner.title")}
            placeholder={t("partner.placeholder")}
            onChange={(event) => {
              setError(null);
              setPitch(event.target.value);
            }}
          />
          {error && (
            <Typography variant="plain" color="danger" level="body-sm">
              {error}
            </Typography>
          )}
          <Button
            disabled={isPending || pitch.trim().length < PITCH_MIN_LENGTH}
            onClick={() => submit()}
            css={{ alignSelf: "flex-end" }}
          >
            {t("partner.submit")}
          </Button>
        </Stack>
      )}
    </SettingsCard>
  );
});
