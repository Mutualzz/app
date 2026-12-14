import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { BitField, spaceFlags } from "@mutualzz/bitfield";
import type {
  APIAttachment,
  APIMessageEmbed,
  APIReportContent,
  APIReportDetail
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  reportId: string;
  content: APIReportContent;
}

interface NsfwState {
  targetKey:
    | "report.safety.targetPost"
    | "report.safety.targetSpace"
    | "report.safety.targetChannel";
  nsfw: boolean;
  locked: boolean;
}

interface MediaState {
  attachments: APIAttachment[];
  embeds: APIMessageEmbed[];
}

type NsfwChange = { nsfw: boolean; locked: boolean };
type MediaRemoval =
  | { attachmentId: string }
  | { embedIndex: number; embedUrl: string };

const nsfwStateFor = (content: APIReportContent): NsfwState | null => {
  if (content.type === "post")
    return {
      targetKey: "report.safety.targetPost",
      nsfw: Boolean(content.data.post.nsfw),
      locked: Boolean(content.data.post.nsfwDetected)
    };
  if (content.type === "space")
    return {
      targetKey: "report.safety.targetSpace",
      nsfw: Boolean(content.data.space.nsfw),
      locked: BitField.fromString(
        spaceFlags,
        content.data.space.flags.toString()
      ).has("NsfwLocked")
    };
  if (content.type === "message" && !content.data.isDirectMessage)
    return {
      targetKey: "report.safety.targetChannel",
      nsfw: content.data.channelNsfw,
      locked: content.data.channelNsfwLocked
    };
  return null;
};

const mediaStateFor = (content: APIReportContent): MediaState | null => {
  if (content.type === "message")
    return {
      attachments: content.data.reported.attachments ?? [],
      embeds: content.data.reported.embeds ?? []
    };
  if (content.type === "post")
    return {
      attachments: content.data.post.attachments ?? [],
      embeds: content.data.post.embeds ?? []
    };
  return null;
};

export function StaffReportSafetyActions({ reportId, content }: Props) {
  const app = useAppStore();
  const { t } = useTranslation("staff");
  const queryClient = useQueryClient();

  const nsfwState = nsfwStateFor(content);
  const mediaState = mediaStateFor(content);

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["staff-report", reportId] });

  const { mutate: changeNsfw, isPending: changingNsfw } = useMutation({
    mutationKey: ["staff-report-nsfw", reportId],
    mutationFn: (change: NsfwChange) =>
      app.rest.post<{ report: APIReportDetail }>(
        `/staff/reports/${reportId}/nsfw`,
        change
      ),
    onSuccess: () => {
      refresh();
      toast.success(t("report.safety.nsfwUpdated"));
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : t("report.safety.errorNsfw")
      )
  });

  const { mutate: removeMedia, isPending: removingMedia } = useMutation({
    mutationKey: ["staff-report-remove-media", reportId],
    mutationFn: (removal: MediaRemoval) =>
      app.rest.post<{ report: APIReportDetail }>(
        `/staff/reports/${reportId}/remove-media`,
        removal
      ),
    onSuccess: () => {
      refresh();
      toast.success(t("report.safety.mediaRemoved"));
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : t("report.safety.errorMedia")
      )
  });

  const removableAttachments =
    mediaState?.attachments.filter(
      (attachment) => attachment.nsfwStatus !== "removed" && attachment.url
    ) ?? [];
  const removableEmbeds =
    mediaState?.embeds
      .map((embed, index) => ({ embed, index }))
      .filter(({ embed }) => embed.type !== "post") ?? [];

  if (
    !nsfwState &&
    removableAttachments.length === 0 &&
    removableEmbeds.length === 0
  )
    return null;

  const busy = changingNsfw || removingMedia;
  const target = nsfwState ? t(nsfwState.targetKey) : "";

  return (
    <Paper
      variant="outlined"
      borderRadius={8}
      p={1.25}
      boxShadow="none !important"
      direction="column"
      spacing={1}
    >
      <Typography level="body-xs" fontWeight={600}>
        {t("report.safety.title")}
      </Typography>

      {nsfwState && (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          css={{ flexWrap: "wrap" }}
        >
          <Typography level="body-sm">
            {nsfwState.nsfw
              ? nsfwState.locked
                ? t("report.safety.markedLocked", { target })
                : t("report.safety.marked", { target })
              : t("report.safety.notMarked", { target })}
          </Typography>
          <Stack direction="row" spacing={1}>
            {nsfwState.nsfw ? (
              <>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  disabled={busy}
                  onClick={() =>
                    changeNsfw({ nsfw: true, locked: !nsfwState.locked })
                  }
                >
                  {nsfwState.locked
                    ? t("report.safety.unlock")
                    : t("report.safety.lock")}
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  disabled={busy}
                  onClick={() => changeNsfw({ nsfw: false, locked: false })}
                >
                  {t("report.safety.unmark")}
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  color="danger"
                  variant="soft"
                  disabled={busy}
                  onClick={() => changeNsfw({ nsfw: true, locked: true })}
                >
                  {t("report.safety.markAndLock")}
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  disabled={busy}
                  onClick={() => changeNsfw({ nsfw: true, locked: false })}
                >
                  {t("report.safety.mark")}
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      )}

      {removableAttachments.map((attachment) => (
        <Stack
          key={attachment.id}
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Typography
            level="body-sm"
            css={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {attachment.filename}
            <Typography level="body-xs" textColor="muted">
              {" "}
              · {attachment.contentType}
            </Typography>
          </Typography>
          <Button
            size="sm"
            color="danger"
            variant="soft"
            disabled={busy}
            css={{ flexShrink: 0 }}
            onClick={() => removeMedia({ attachmentId: attachment.id })}
          >
            {t("report.safety.removeFile")}
          </Button>
        </Stack>
      ))}

      {removableEmbeds.map(({ embed, index }) => (
        <Stack
          key={`${index}-${embed.url ?? ""}`}
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Typography
            level="body-sm"
            css={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {embed.title || embed.url}
          </Typography>
          <Button
            size="sm"
            color="danger"
            variant="soft"
            disabled={busy}
            css={{ flexShrink: 0 }}
            onClick={() =>
              removeMedia({ embedIndex: index, embedUrl: embed.url ?? "" })
            }
          >
            {t("report.safety.removePreview")}
          </Button>
        </Stack>
      ))}
    </Paper>
  );
}
