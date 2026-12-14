import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { UserAvatar } from "@components/User/UserAvatar";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { XIcon } from "@phosphor-icons/react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import type { APIThreadMember } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { ThreadAddMembersModal } from "@components/Thread/ThreadAddMembersModal";
import { errorMessage, threadMembersQueryKey } from "@utils/threads";

interface Props {
  thread: Channel;
}

interface RowProps {
  thread: Channel;
  threadMember: APIThreadMember;
  canRemove: boolean;
}

const truncated = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

const ThreadMemberRow = observer(
  ({ thread, threadMember, canRemove }: RowProps) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const member = thread.space?.members.get(threadMember.userId);
    const user = member?.user ?? threadMember.user;
    const displayName =
      member?.displayName ??
      threadMember.user?.globalName ??
      threadMember.user?.username ??
      "";

    const { mutate: removeMember, isPending } = useMutation({
      mutationKey: ["remove-thread-member", thread.id, threadMember.userId],
      mutationFn: () =>
        app.channels.removeThreadMember(thread.id, threadMember.userId),
      onSuccess: () =>
        toast.success(t("threads.membersRemoveSuccess", { name: displayName })),
      onError: (error) => toast.error(errorMessage(error, t("threads.failed"))),
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: threadMembersQueryKey(thread.id)
        })
    });

    return (
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={3}
        px={2.5}
        py={2}
        minHeight={52}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={2.5}
          minWidth={0}
          flex={1}
        >
          <UserAvatar user={user} member={member} size={36} />
          <Stack direction="column" minWidth={0}>
            <Typography level="body-md" fontWeight={500} css={truncated}>
              {displayName}
            </Typography>
            <Typography level="body-xs" textColor="muted" css={truncated}>
              @{user?.username}
            </Typography>
          </Stack>
        </Stack>
        {canRemove && (
          <Tooltip content={t("threads.membersRemove")} placement="top">
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              aria-label={t("threads.membersRemove")}
              disabled={isPending}
              onClick={() => removeMember()}
            >
              <XIcon />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    );
  }
);

export const ThreadMembersModal = observer(({ thread }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { openModal, closeModal } = useModal();

  const me = thread.space?.members.me;
  const canRemoveOthers =
    !!me?.canManageThreads(thread) || thread.isThreadOwner;
  const canAddMembers = !!me?.canAddThreadMembers(thread);

  const { data: threadMembers, isLoading } = useQuery({
    queryKey: threadMembersQueryKey(thread.id),
    queryFn: () => app.channels.fetchThreadMembers(thread.id),
    staleTime: 30_000
  });

  return (
    <Paper
      direction="column"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      height="75vh"
      width="35vw"
      minWidth="22rem"
      borderRadius={12}
      justifyContent="space-between"
    >
      <Stack p={4} direction="column" spacing={2.5} flex={1} minHeight={0}>
        <Stack direction="column" spacing={1}>
          <Typography level="h4" fontWeight="bold">
            {t("threads.members")}
          </Typography>
          <Typography level="body-sm" textColor="secondary">
            {t("threads.membersDescription", { name: thread.name ?? "" })}
          </Typography>
        </Stack>

        <Stack direction="column" flex={1} minHeight={0} overflow="auto">
          {!isLoading && (threadMembers ?? []).length === 0 && (
            <Typography level="body-sm" textColor="secondary">
              {t("threads.membersEmpty")}
            </Typography>
          )}

          {(threadMembers ?? []).map((threadMember) => (
            <ThreadMemberRow
              key={threadMember.userId}
              thread={thread}
              threadMember={threadMember}
              canRemove={
                canRemoveOthers && threadMember.userId !== app.account?.id
              }
            />
          ))}
        </Stack>
      </Stack>

      <Paper
        p={4}
        borderBottom="0 !important"
        borderLeft="0 !important"
        borderRight="0 !important"
        elevation={app.settings?.preferEmbossed ? 5 : 3}
        direction="row"
        spacing={2.5}
      >
        <Button size="lg" expand color="neutral" onClick={() => closeModal()}>
          {tCommon("close")}
        </Button>
        {canAddMembers && (
          <Button
            size="lg"
            expand
            color="primary"
            onClick={() =>
              openModal(
                `thread-add-members-${thread.id}`,
                <ThreadAddMembersModal thread={thread} />
              )
            }
          >
            {t("threads.addMembers")}
          </Button>
        )}
      </Paper>
    </Paper>
  );
});
