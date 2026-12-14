import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { ContextMenu } from "@components/ContextMenu";
import { ContextItem } from "@components/ContextItem";
import { type Channel } from "@stores/objects/Channel";
import { Divider } from "@mutualzz/ui-web";
import {
  ArchiveIcon,
  ArrowsOutSimpleIcon,
  GearSixIcon,
  LockSimpleIcon,
  LockSimpleOpenIcon,
  PushPinIcon,
  PushPinSlashIcon,
  SignOutIcon,
  TrashIcon,
  UserPlusIcon,
  UsersIcon
} from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ThreadSettingsModal } from "@components/Thread/ThreadSettingsModal";
import { ThreadAddMembersModal } from "@components/Thread/ThreadAddMembersModal";
import { ThreadMembersModal } from "@components/Thread/ThreadMembersModal";
import { errorMessage, threadLabelKey } from "@utils/threads";
import { useTranslation } from "react-i18next";
import { Fragment, type ReactNode } from "react";
import { toast } from "react-toastify";

interface Props {
  thread: Channel;
}

export const ThreadContextMenu = observer(({ thread }: Props) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const confirmDelete = useConfirmDelete();
  const { t } = useTranslation("chat");
  const navigate = useNavigate();

  const readState = app.readStates.get(thread.id);
  const me = thread.space?.members.me;
  const canManage = !!me?.canManageThreads(thread);
  const canEditBasics = canManage || thread.isThreadOwner;
  const canAddMembers = !!me?.canAddThreadMembers(thread);
  const canSeeMembers = thread.isPrivateThread && !!me?.canViewChannel(thread);
  const canUnarchive =
    canManage || (thread.isThreadOwner && !thread.threadLocked);

  const onError = (error: unknown) =>
    toast.error(errorMessage(error, t("threads.failed")));

  const { mutate: update, isPending: isUpdating } = useMutation({
    mutationKey: ["update-thread", thread.id],
    mutationFn: (changes: {
      archived?: boolean;
      locked?: boolean;
      pinned?: boolean;
    }) => app.channels.updateThread(thread.id, changes),
    onError
  });

  const { mutate: toggleJoined, isPending: isJoining } = useMutation({
    mutationKey: ["thread-membership", thread.id],
    mutationFn: () =>
      thread.threadJoined
        ? app.channels.leaveThread(thread.id)
        : app.channels.joinThread(thread.id),
    onError
  });

  const isPending = isUpdating || isJoining;

  const openGroup = thread.spaceId && app.channels.activeId !== thread.id && (
    <ContextItem
      onClick={() => {
        app.setOpenThreadId(null);
        navigate({
          to: "/spaces/$spaceId/$channelId",
          params: { spaceId: thread.spaceId!, channelId: thread.id }
        });
      }}
      endDecorator={<ArrowsOutSimpleIcon weight="bold" />}
    >
      {t("threads.openFullView")}
    </ContextItem>
  );

  const readGroup = readState && (
    <ContextItem onClick={() => readState.ack()} disabled={!readState.isUnread}>
      {t("contextMenu.markAsRead")}
    </ContextItem>
  );

  const manageGroup = (canEditBasics ||
    canManage ||
    canAddMembers ||
    canSeeMembers) && (
    <>
      {canSeeMembers && (
        <ContextItem
          onClick={() =>
            openModal(
              `thread-members-${thread.id}`,
              <ThreadMembersModal thread={thread} />
            )
          }
          endDecorator={<UsersIcon weight="fill" />}
        >
          {t("threads.members")}
        </ContextItem>
      )}
      {canAddMembers && (
        <ContextItem
          onClick={() =>
            openModal(
              `thread-add-members-${thread.id}`,
              <ThreadAddMembersModal thread={thread} />
            )
          }
          endDecorator={<UserPlusIcon weight="fill" />}
        >
          {t("threads.addMembers")}
        </ContextItem>
      )}
      {canEditBasics && (
        <ContextItem
          onClick={() =>
            openModal(
              `thread-settings-${thread.id}`,
              <ThreadSettingsModal thread={thread} />
            )
          }
          endDecorator={<GearSixIcon weight="fill" />}
        >
          {t(threadLabelKey(thread, "settings"))}
        </ContextItem>
      )}
      {canEditBasics && (thread.threadArchived ? canUnarchive : true) && (
        <ContextItem
          disabled={isPending}
          onClick={() => update({ archived: !thread.threadArchived })}
          endDecorator={<ArchiveIcon weight="fill" />}
        >
          {thread.threadArchived
            ? t(threadLabelKey(thread, "unarchive"))
            : t(threadLabelKey(thread, "archive"))}
        </ContextItem>
      )}
      {canManage && (
        <ContextItem
          disabled={isPending}
          onClick={() => update({ locked: !thread.threadLocked })}
          endDecorator={
            thread.threadLocked ? (
              <LockSimpleOpenIcon weight="fill" />
            ) : (
              <LockSimpleIcon weight="fill" />
            )
          }
        >
          {thread.threadLocked
            ? t(threadLabelKey(thread, "unlock"))
            : t(threadLabelKey(thread, "lock"))}
        </ContextItem>
      )}
      {canManage && thread.isForumPost && (
        <ContextItem
          disabled={isPending}
          onClick={() => update({ pinned: !thread.isPinnedPost })}
          endDecorator={
            thread.isPinnedPost ? (
              <PushPinSlashIcon weight="fill" />
            ) : (
              <PushPinIcon weight="fill" />
            )
          }
        >
          {thread.isPinnedPost ? t("forum.unpinPost") : t("forum.pinPost")}
        </ContextItem>
      )}
    </>
  );

  const dangerGroup = (
    <>
      {(thread.threadJoined || !thread.isPrivateThread) && (
        <ContextItem
          disabled={isPending}
          color={thread.threadJoined ? "danger" : undefined}
          onClick={() => toggleJoined()}
          endDecorator={
            thread.threadJoined ? <SignOutIcon weight="fill" /> : undefined
          }
        >
          {thread.threadJoined
            ? t(threadLabelKey(thread, "leave"))
            : t("threads.join")}
        </ContextItem>
      )}
      {canManage && (
        <ContextItem
          color="danger"
          disabled={isPending}
          endDecorator={<TrashIcon weight="fill" />}
          onClick={({ event }) =>
            confirmDelete({
              event,
              modalId: `delete-thread-${thread.id}`,
              title: t(threadLabelKey(thread, "deleteTitle")),
              description: t(threadLabelKey(thread, "deleteBody"), {
                name: thread.name ?? ""
              }),
              onConfirm: () =>
                app.channels.deleteThread(thread.id).catch(onError)
            })
          }
        >
          {t(threadLabelKey(thread, "delete"))}
        </ContextItem>
      )}
    </>
  );

  const menuGroups: ReactNode[] = [
    openGroup,
    readGroup,
    manageGroup,
    dangerGroup
  ].filter(Boolean);

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={`thread-${thread.id}`}
      key={thread.id}
    >
      {menuGroups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 && <Divider css={{ opacity: 0.5 }} />}
          {group}
        </Fragment>
      ))}
    </ContextMenu>
  );
});
