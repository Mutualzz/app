import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useForum } from "@hooks/useForum";
import { ForumTagPicker } from "@components/Forum/ForumTags";
import { sortedForumTags } from "@utils/forums";
import { FORUM_POST_MAX_TAGS } from "@mutualzz/types";
import {
  formatSlowmodeDuration,
  SLOWMODE_OPTIONS_SECONDS
} from "@mutualzz/client";
import {
  Button,
  Option,
  Select,
  Stack,
  Switch,
  Typography
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import {
  autoArchiveLabelKey,
  errorMessage,
  THREAD_AUTO_ARCHIVE_OPTIONS,
  threadLabelKey
} from "@utils/threads";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  thread: Channel;
}

const SwitchRow = ({
  label,
  hint,
  checked,
  onChange
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <Stack direction="row" alignItems="center" spacing={2}>
    <Stack direction="column" flex={1} minWidth={0}>
      <Typography level="body-sm" weight={500}>
        {label}
      </Typography>
      {hint && (
        <Typography level="body-xs" textColor="muted">
          {hint}
        </Typography>
      )}
    </Stack>
    <Switch
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  </Stack>
);

export const ThreadSettingsModal = observer(({ thread }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const me = thread.space?.members.me;
  const canManage = !!me?.canManageThreads(thread);
  const canEditBasics = canManage || thread.isThreadOwner;

  const [name, setName] = useState(thread.name ?? "");
  const [autoArchiveMinutes, setAutoArchiveMinutes] = useState(
    thread.thread?.autoArchiveMinutes ?? 1440
  );
  const [rateLimitPerUser, setRateLimitPerUser] = useState(
    thread.rateLimitPerUser
  );
  const [invitable, setInvitable] = useState(thread.thread?.invitable ?? true);
  const [locked, setLocked] = useState(thread.threadLocked);
  const initialTagIds = thread.thread?.appliedTagIds ?? [];
  const [tagIds, setTagIds] = useState<string[]>(initialTagIds);
  const [pinned, setPinned] = useState(thread.isPinnedPost);
  const { data: forum } = useForum(thread.isForumPost ? thread.parentId : null);
  const forumTags = sortedForumTags(forum?.tags);
  const tagsChanged =
    tagIds.length !== initialTagIds.length ||
    tagIds.some((tagId) => !initialTagIds.includes(tagId));

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["thread-settings", thread.id],
    mutationFn: () => {
      const changes: Parameters<typeof app.channels.updateThread>[1] = {};
      const trimmedName = name.trim();
      if (canEditBasics && trimmedName && trimmedName !== thread.name)
        changes.name = trimmedName;
      if (
        canEditBasics &&
        autoArchiveMinutes !== thread.thread?.autoArchiveMinutes
      )
        changes.autoArchiveMinutes = autoArchiveMinutes;
      if (canManage && rateLimitPerUser !== thread.rateLimitPerUser)
        changes.rateLimitPerUser = rateLimitPerUser;
      if (
        thread.isPrivateThread &&
        canEditBasics &&
        invitable !== thread.thread?.invitable
      )
        changes.invitable = invitable;
      if (canManage && locked !== thread.threadLocked) changes.locked = locked;
      if (thread.isForumPost && canEditBasics && tagsChanged)
        changes.appliedTagIds = tagIds;
      if (thread.isForumPost && canManage && pinned !== thread.isPinnedPost)
        changes.pinned = pinned;
      if (Object.keys(changes).length === 0) return Promise.resolve(thread);
      return app.channels.updateThread(thread.id, changes);
    },
    onSuccess: () => closeModal(),
    onError: (error) => toast.error(errorMessage(error, t("threads.failed")))
  });

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={2.5}
      width={460}
      maxWidth="100%"
    >
      <Typography level="h5" fontWeight="bold">
        {t(threadLabelKey(thread, "settings"))}
      </Typography>
      {canEditBasics && (
        <>
          <InputWithLabel
            name="threadName"
            label={t(threadLabelKey(thread, "name"))}
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
          <Stack direction="column" spacing={1}>
            <Typography level="body-sm" weight={500}>
              {t("threads.autoArchive")}
            </Typography>
            <Select
              value={autoArchiveMinutes}
              onValueChange={(value) => setAutoArchiveMinutes(Number(value))}
            >
              {THREAD_AUTO_ARCHIVE_OPTIONS.map((minutes) => (
                <Option key={minutes} value={minutes}>
                  {t(autoArchiveLabelKey(minutes))}
                </Option>
              ))}
            </Select>
          </Stack>
        </>
      )}
      {thread.isForumPost && canEditBasics && forumTags.length > 0 && (
        <Stack direction="column" spacing={1}>
          <Typography level="body-sm" weight={500}>
            {t("forum.tags")}
          </Typography>
          <ForumTagPicker
            tags={forumTags}
            value={tagIds}
            onChange={setTagIds}
            canUseModerated={canManage}
            initialValue={initialTagIds}
            max={FORUM_POST_MAX_TAGS}
          />
        </Stack>
      )}
      {canManage && (
        <Stack direction="column" spacing={1}>
          <Typography level="body-sm" weight={500}>
            {tSpace("channels.slowmode")}
          </Typography>
          <Select
            value={rateLimitPerUser}
            onValueChange={(value) => setRateLimitPerUser(Number(value))}
          >
            {SLOWMODE_OPTIONS_SECONDS.map((seconds) => (
              <Option key={seconds} value={seconds}>
                {seconds === 0
                  ? tSpace("channels.slowmodeOff")
                  : formatSlowmodeDuration(seconds, tCommon)}
              </Option>
            ))}
          </Select>
        </Stack>
      )}
      {thread.isPrivateThread && canEditBasics && (
        <SwitchRow
          label={t("threads.invitable")}
          hint={t("threads.invitableHint")}
          checked={invitable}
          onChange={setInvitable}
        />
      )}
      {thread.isForumPost && canManage && (
        <SwitchRow
          label={t("forum.pinPost")}
          hint={t("forum.pinHint")}
          checked={pinned}
          onChange={setPinned}
        />
      )}
      {canManage && (
        <SwitchRow
          label={t(threadLabelKey(thread, "lock"))}
          hint={t(threadLabelKey(thread, "lockedNotice"))}
          checked={locked}
          onChange={setLocked}
        />
      )}
      <Stack direction="row" spacing={1.25}>
        <Button
          color="neutral"
          expand
          disabled={isPending}
          onClick={() => closeModal()}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          expand
          loading={isPending}
          onClick={() => save()}
        >
          {tCommon("save")}
        </Button>
      </Stack>
    </Paper>
  );
});
