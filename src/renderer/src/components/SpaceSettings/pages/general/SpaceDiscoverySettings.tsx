import { DiscoveryRequirementList } from "@components/Explore/DiscoveryRequirementList";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceDiscoveryState } from "@mutualzz/types";
import { Button, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
}

const PITCH_MIN_LENGTH = 20;
const PITCH_MAX_LENGTH = 1000;

export const spaceDiscoveryQueryKey = (spaceId: string) =>
  ["space-discovery", spaceId] as const;

export const SpaceDiscoverySettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("space");
  const [pitch, setPitch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data, error: loadError } = useQuery({
    queryKey: spaceDiscoveryQueryKey(space.id),
    queryFn: () =>
      app.rest.get<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`)
  });

  const storeState = (state: APISpaceDiscoveryState) =>
    queryClient.setQueryData(spaceDiscoveryQueryKey(space.id), state);

  const { mutate: apply, isPending: isApplying } = useMutation({
    mutationKey: ["space-discovery-apply", space.id],
    mutationFn: () =>
      app.rest.post<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`, {
        pitch: pitch.trim()
      }),
    onSuccess: (state) => {
      storeState(state);
      setPitch("");
      setError(null);
      toast.success(t("discovery.submitted"));
    },
    onError: (exception) =>
      setError(exception.message || t("profile.genericError"))
  });

  const { mutate: withdraw, isPending: isWithdrawing } = useMutation({
    mutationKey: ["space-discovery-withdraw", space.id],
    mutationFn: () =>
      app.rest.delete<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`),
    onSuccess: storeState,
    onError: (exception) =>
      toast.error(exception.message || t("profile.genericError"))
  });

  if (loadError)
    return (
      <Typography variant="plain" color="danger" level="body-sm">
        {loadError.message}
      </Typography>
    );

  if (!data) return null;

  const { application, requirements, canApply, canReapplyAt, listed } = data;
  const status = application?.status;
  const isPending = status === "pending";
  const isListed = status === "approved" && listed;
  const statusDescription = isListed
    ? t("discovery.listed")
    : isPending
      ? t("discovery.pending")
      : t("discovery.description");

  return (
    <Stack direction="column" spacing={2} maxWidth={640}>
      <SettingsCard
        title={t("discovery.title")}
        description={statusDescription}
      >
        {status === "rejected" && (
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-sm">
              {canReapplyAt
                ? t("discovery.rejectedUntil", {
                    date: dayjs(canReapplyAt).format("MMM D, YYYY")
                  })
                : t("discovery.rejected")}
            </Typography>
            {application?.staffResponse && (
              <Typography level="body-sm" textColor="muted">
                {t("discovery.response", { text: application.staffResponse })}
              </Typography>
            )}
          </Stack>
        )}

        {status === "delisted" && (
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-sm">{t("discovery.delisted")}</Typography>
            {application?.staffResponse && (
              <Typography level="body-sm" textColor="muted">
                {t("discovery.response", { text: application.staffResponse })}
              </Typography>
            )}
          </Stack>
        )}

        {(isPending || isListed) && (
          <Button
            color="danger"
            variant="soft"
            disabled={isWithdrawing}
            onClick={() => withdraw()}
            css={{ alignSelf: "flex-start" }}
          >
            {isListed ? t("discovery.unlist") : t("discovery.withdraw")}
          </Button>
        )}
      </SettingsCard>

      {!isPending && !isListed && (
        <SettingsCard
          title={t("discovery.requirementsTitle")}
          description={t("discovery.requirementsDescription")}
        >
          <DiscoveryRequirementList requirements={requirements} />
        </SettingsCard>
      )}

      {canApply && (
        <SettingsCard
          title={t("discovery.applyTitle")}
          description={t("discovery.applyDescription")}
        >
          <Stack direction="column" spacing={1.5}>
            <Textarea
              value={pitch}
              rows={4}
              maxLength={PITCH_MAX_LENGTH}
              disabled={isApplying}
              aria-label={t("discovery.applyTitle")}
              placeholder={t("discovery.placeholder")}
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
              disabled={isApplying || pitch.trim().length < PITCH_MIN_LENGTH}
              onClick={() => apply()}
              css={{ alignSelf: "flex-end" }}
            >
              {t("discovery.submit")}
            </Button>
          </Stack>
        </SettingsCard>
      )}
    </Stack>
  );
});
