import { Button } from "@components/Button";
import { ChangelogCopyLinkButton } from "@components/Changelog/ChangelogCopyLinkButton";
import { ChangelogDetail } from "@components/Changelog/ChangelogDetail";
import { ALL_CHANGELOG_PLATFORMS } from "@components/Changelog/changelogPlatform";
import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { Paper } from "@components/Paper";
import { TicketPaneHeader } from "@components/Support/TicketPaneHeader";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface StaffChangelogViewProps {
  changelog: APIChangelog;
  onBack: () => void;
  onDeleted: () => void;
}

export const StaffChangelogView = observer(
  ({ changelog, onBack, onDeleted }: StaffChangelogViewProps) => {
    const app = useAppStore();
    const { openModal } = useModal();
    const { t } = useTranslation("staff");

    const deleteMutation = useMutation({
      mutationFn: () => app.rest.delete(`/staff/changelogs/${changelog.id}`),
      onSuccess: () => {
        toast.success(t("changelogs.deleted"));
        onDeleted();
      },
      onError: () => {
        toast.error(t("changelogs.errors.delete"));
      }
    });

    const confirmDelete = () =>
      openModal(
        `delete-changelog-${changelog.id}`,
        <DeleteConfirm
          title={t("changelogs.deleteTitle")}
          description={t("changelogs.deleteConfirm", {
            title: changelog.title
          })}
          onConfirm={() => deleteMutation.mutateAsync()}
        />
      );

    return (
      <Stack direction="column" flex={1} minHeight={0}>
        <TicketPaneHeader
          title={changelog.title}
          subtitle={dayjs(changelog.publishedAt).format("MMM D, YYYY h:mm A")}
          onBack={onBack}
          trailing={
            <Stack direction="row" spacing={0.75} flexShrink={0}>
              <ChangelogCopyLinkButton changelogId={changelog.id} />
              <Button
                size="sm"
                variant="soft"
                color="danger"
                startDecorator={<TrashIcon />}
                disabled={deleteMutation.isPending}
                onClick={confirmDelete}
              >
                {t("changelogs.delete")}
              </Button>
            </Stack>
          }
        />
        <Stack
          direction="column"
          flex={1}
          minHeight={0}
          overflow="auto"
          alignItems="center"
          css={{ padding: 20 }}
        >
          <Paper
            p={0}
            overflow="hidden"
            maxWidth={600}
            width="100%"
            direction="column"
            borderRadius={20}
            elevation={app.settings?.preferEmbossed ? 5 : 3}
            color="neutral"
            css={{ flexShrink: 0 }}
          >
            <ChangelogDetail
              key={changelog.id}
              changelog={changelog}
              badgeLabel={t("common:whatsNew.title")}
              platforms={ALL_CHANGELOG_PLATFORMS}
            />
          </Paper>
        </Stack>
      </Stack>
    );
  }
);
