import { Button } from "@components/Button";
import { NsfwMediaBlur } from "@components/Message/NsfwMediaBlur";
import { Paper } from "@components/Paper";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppStore } from "@hooks/useStores";
import type { APISafetyReviewItem } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { isSafetyFilterError } from "@utils/safetyFilter";
import dayjs from "dayjs";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const statusColors = {
  review: "warning",
  failed: "danger",
  removed: "danger",
  cleared: "success",
  confirmed: "neutral"
} as const;

const CLEARABLE = new Set(["review", "removed", "failed", "confirmed"]);
const CONFIRMABLE = new Set(["review", "removed", "failed"]);
const PREVIEW_MAX_SIZE = 160;

export const SAFETY_REVIEW_QUERY_KEY = ["staff-safety-review"] as const;

const ScanPreview = ({ item }: { item: APISafetyReviewItem }) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");
  const isImage = item.contentType.startsWith("image/");
  const isVideo = item.contentType.startsWith("video/");

  const { data: blob, error } = useQuery({
    queryKey: [...SAFETY_REVIEW_QUERY_KEY, "media", item.id],
    queryFn: () => app.rest.getBlob(`/staff/safety-review/${item.id}/media`),
    enabled: item.hasFile && (isImage || isVideo),
    staleTime: Infinity
  });

  const objectUrl = useMemo(
    () => (blob ? URL.createObjectURL(blob) : null),
    [blob]
  );
  useEffect(
    () => () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    },
    [objectUrl]
  );

  const frame = {
    width: PREVIEW_MAX_SIZE,
    height: PREVIEW_MAX_SIZE,
    borderRadius: 8,
    flexShrink: 0
  };

  if (!item.hasFile || error || (!isImage && !isVideo))
    return (
      <Paper
        variant="outlined"
        alignItems="center"
        justifyContent="center"
        p={1}
        css={frame}
      >
        <Typography level="body-xs" textColor="muted" textAlign="center">
          {!item.hasFile || error
            ? t("safetyReview.fileDeleted")
            : item.contentType}
        </Typography>
      </Paper>
    );

  if (!objectUrl) return <Paper variant="soft" css={frame} />;

  return (
    <NsfwMediaBlur borderRadius={8} active>
      {isVideo ? (
        <video
          src={objectUrl}
          controls
          css={{ ...frame, objectFit: "contain", background: "#000" }}
        />
      ) : (
        <img
          src={objectUrl}
          alt={item.filename ?? ""}
          css={{ ...frame, objectFit: "contain", display: "block" }}
        />
      )}
    </NsfwMediaBlur>
  );
};

export const SafetyReviewCard = ({ item }: { item: APISafetyReviewItem }) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const { mutate: decide, isPending } = useMutation({
    mutationFn: (decision: "clear" | "confirm") =>
      app.rest.post<APISafetyReviewItem>(
        `/staff/safety-review/${item.id}/${decision}`,
        {}
      ),
    onSuccess: (_updated, decision) => {
      toast.success(
        t(
          decision === "clear"
            ? "safetyReview.clearedToast"
            : "safetyReview.confirmedToast"
        )
      );
      void queryClient.invalidateQueries({ queryKey: SAFETY_REVIEW_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
    },
    onError: (error) => {
      if (isSafetyFilterError(error)) return;
      toast.error(
        error instanceof Error ? error.message : t("safetyReview.errorAction")
      );
    }
  });

  const uploaderName =
    item.uploader?.globalName || item.uploader?.username || item.uploaderId;

  return (
    <Paper
      variant="soft"
      borderRadius={10}
      p={1.5}
      boxShadow="none !important"
      direction="row"
      spacing={1.5}
      elevation={embossed ? 1 : 0}
    >
      <ScanPreview item={item} />
      <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          spacing={1}
        >
          <Typography
            level="body-sm"
            fontWeight="bold"
            css={{ cursor: "pointer" }}
            onClick={() =>
              navigate({
                to: "/staff/users/$userId",
                params: { userId: item.uploaderId }
              })
            }
          >
            {uploaderName}
          </Typography>
          <Typography
            level="body-xs"
            fontWeight={700}
            color={statusColors[item.status as keyof typeof statusColors]}
            css={{ textTransform: "uppercase" }}
            flexShrink={0}
          >
            {t(`safetyReview.status.${item.status}`, {
              defaultValue: item.status
            })}
          </Typography>
        </Stack>
        <Typography level="body-xs" textColor="muted">
          {dayjs(item.createdAt).format("MMM D, YYYY h:mm A")}
          {" · "}
          {t(`safetyReview.target.${item.targetType}`)}
          {item.action && (
            <>
              {" · "}
              {t(`safetyReview.action.${item.action}`)}
            </>
          )}
        </Typography>
        {item.filename && (
          <Typography
            level="body-xs"
            textColor="muted"
            overflow="hidden"
            css={{ textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            {item.filename}
          </Typography>
        )}
        {item.highScore !== null && item.nsfwScore !== null && (
          <Typography level="body-xs" textColor="muted">
            {t("safetyReview.scores", {
              high: item.highScore.toFixed(2),
              nsfw: item.nsfwScore.toFixed(2)
            })}
          </Typography>
        )}
        {item.status === "failed" && item.lastError && (
          <Typography level="body-xs" color="danger">
            {item.lastError}
          </Typography>
        )}
        {item.reviewedAt && (
          <Typography level="body-xs" textColor="muted">
            {t("safetyReview.reviewedAt", {
              date: dayjs(item.reviewedAt).format("MMM D, YYYY h:mm A")
            })}
          </Typography>
        )}
        <Stack direction="row" spacing={1} mt="auto" pt={0.5}>
          {CLEARABLE.has(item.status) && (
            <Button
              size="sm"
              color="success"
              variant="soft"
              disabled={isPending}
              onClick={() => decide("clear")}
            >
              {t("safetyReview.clear")}
            </Button>
          )}
          {CONFIRMABLE.has(item.status) && item.status !== "removed" && (
            <Button
              size="sm"
              color="danger"
              variant="soft"
              disabled={isPending}
              onClick={() => decide("confirm")}
            >
              {t("safetyReview.confirm")}
            </Button>
          )}
          {item.status === "removed" && (
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              disabled={isPending}
              onClick={() => decide("confirm")}
            >
              {t("safetyReview.keepRemoved")}
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
};
