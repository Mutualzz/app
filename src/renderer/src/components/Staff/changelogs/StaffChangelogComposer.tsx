import { jxlAccept } from "@utils/jxl";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { useIsTicketViewNarrow } from "@components/Support/TicketSplitView";
import { Tooltip } from "@components/Tooltip";
import { ChangelogDetail } from "@components/Changelog/ChangelogDetail";
import { ALL_CHANGELOG_PLATFORMS } from "@components/Changelog/changelogPlatform";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog } from "@mutualzz/types";
import { Input, Stack, Textarea, Typography, useTheme } from "@mutualzz/ui-web";
import { ArrowLeftIcon, ImageIcon, XIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import type { ChangelogDraftState } from "./useChangelogDraft";

interface StaffChangelogComposerProps {
  draftState: ChangelogDraftState;
  onBack: () => void;
  onPublished: (changelog: APIChangelog) => void;
}

const IMAGE_TYPES = "image/png,image/jpeg,image/gif,image/webp";

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <Stack direction="column" spacing={0.35} flex={1} minWidth={0}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </Stack>
);

export const StaffChangelogComposer = observer(
  ({ draftState, onBack, onPublished }: StaffChangelogComposerProps) => {
    const app = useAppStore();
    const narrow = useIsTicketViewNarrow();
    const { theme } = useTheme();
    const { t } = useTranslation("staff");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const {
      draft,
      updateDraft,
      imageFile,
      setImageFile,
      resetDraft,
      canPublish,
      toFormData,
      previewChangelog
    } = draftState;

    const publishMutation = useMutation({
      mutationFn: () =>
        app.rest.postFormData<APIChangelog>("/staff/changelogs", toFormData()),
      onSuccess: (changelog) => {
        toast.success(t("changelogs.published"));
        resetDraft();
        onPublished(changelog);
      },
      onError: () => {
        toast.error(t("changelogs.errors.publish"));
      }
    });

    const versionFields = [
      ["desktopVersion", t("changelogs.desktopVersion")],
      ["desktopRustVersion", t("changelogs.desktopRustVersion")],
      ["mobileVersion", t("changelogs.mobileVersion")]
    ] as const;

    return (
      <Stack direction="column" flex={1} minHeight={0} overflow="auto" p={5}>
        <div
          css={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: theme.spacing(6),
            alignItems: "start",
            [theme.breakpoints.up("lg")]: {
              gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)"
            }
          }}
        >
          <Stack direction="column" spacing={1.5} minWidth={0}>
            <Stack direction="column" spacing={0.5}>
              <Stack direction="row" alignItems="center" spacing={1}>
                {narrow && (
                  <Tooltip content={t("common:back")}>
                    <IconButton
                      size="sm"
                      aria-label={t("common:back")}
                      onClick={onBack}
                    >
                      <ArrowLeftIcon />
                    </IconButton>
                  </Tooltip>
                )}
                <Typography level="h6">{t("changelogs.new")}</Typography>
              </Stack>
              <Typography level="body-sm" textColor="muted">
                {t("changelogs.description")}
              </Typography>
            </Stack>

            <Field label={t("changelogs.titleLabel")}>
              <Input
                placeholder={t("changelogs.titlePlaceholder")}
                value={draft.title}
                onChange={(event) => updateDraft({ title: event.target.value })}
                fullWidth
              />
            </Field>

            <Field label={t("changelogs.bodyLabel")}>
              <Textarea
                placeholder={t("changelogs.bodyPlaceholder")}
                value={draft.body}
                onChange={(event) => updateDraft({ body: event.target.value })}
                rows={10}
              />
            </Field>

            <Field label={t("changelogs.imageLabel")}>
              <input
                ref={fileInputRef}
                type="file"
                accept={`${IMAGE_TYPES}${jxlAccept()}`}
                hidden
                onChange={(event) => {
                  setImageFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
              <Stack direction="row" alignItems="center" spacing={1}>
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  startDecorator={<ImageIcon />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t("changelogs.chooseImage")}
                </Button>
                {imageFile && (
                  <>
                    <Typography
                      level="body-sm"
                      textColor="muted"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      whiteSpace="nowrap"
                      minWidth={0}
                    >
                      {imageFile.name}
                    </Typography>
                    <Button
                      size="sm"
                      variant="plain"
                      color="neutral"
                      startDecorator={<XIcon />}
                      onClick={() => setImageFile(null)}
                    >
                      {t("changelogs.removeImage")}
                    </Button>
                  </>
                )}
              </Stack>
            </Field>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              {versionFields.map(([field, label]) => (
                <Field key={field} label={label}>
                  <Input
                    placeholder={t("changelogs.versionPlaceholder")}
                    value={draft[field]}
                    onChange={(event) =>
                      updateDraft({ [field]: event.target.value })
                    }
                    fullWidth
                  />
                </Field>
              ))}
            </Stack>

            <Stack direction="row">
              <Button
                variant="solid"
                color="primary"
                disabled={!canPublish || publishMutation.isPending}
                onClick={() => publishMutation.mutate()}
              >
                {publishMutation.isPending
                  ? t("changelogs.publishing")
                  : t("changelogs.publish")}
              </Button>
            </Stack>
          </Stack>

          <Stack
            direction="column"
            spacing={1}
            minWidth={0}
            css={{
              [theme.breakpoints.up("lg")]: { position: "sticky", top: 0 }
            }}
          >
            <Typography level="body-xs" textColor="muted">
              {t("changelogs.preview")}
            </Typography>
            <Paper
              p={0}
              overflow="hidden"
              maxWidth={600}
              width="100%"
              direction="column"
              borderRadius={20}
              elevation={app.settings?.preferEmbossed ? 5 : 3}
              color="neutral"
            >
              <ChangelogDetail
                changelog={{
                  ...previewChangelog,
                  title:
                    previewChangelog.title || t("changelogs.titlePlaceholder"),
                  body: previewChangelog.body || t("changelogs.bodyPlaceholder")
                }}
                badgeLabel={t("common:whatsNew.title")}
                platforms={ALL_CHANGELOG_PLATFORMS}
                bodyMaxHeight={360}
              />
            </Paper>
          </Stack>
        </div>
      </Stack>
    );
  }
);
