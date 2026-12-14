import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import {
  Checkbox,
  InputDefault,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { useEffect, useState } from "react";
import { UserAvatar } from "@components/User/UserAvatar";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Button } from "@components/Button";
import { useModal } from "@contexts/Modal.context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import type { Channel } from "@stores/objects/Channel";
import { errorMessage, threadMembersQueryKey } from "@utils/threads";

const MAX_THREAD_MEMBERS_AT_ONCE = 10;

interface Props {
  thread: Channel;
}

export const ThreadAddMembersModal = observer(({ thread }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { closeModal } = useModal();
  const queryClient = useQueryClient();
  const { theme } = useTheme();

  const [search, setSearch] = useState("");
  const [userIds, setUserIds] = useState<string[]>([]);

  const space = thread.space;
  const parent = thread.parent;

  useEffect(() => {
    space?.members.search(search);
  }, [space, search]);

  const { data: threadMembers, isLoading } = useQuery({
    queryKey: threadMembersQueryKey(thread.id),
    queryFn: () => app.channels.fetchThreadMembers(thread.id),
    staleTime: 30_000
  });

  const threadMemberIds = new Set(
    (threadMembers ?? []).map((threadMember) => threadMember.userId)
  );

  const eligibleMembers =
    space?.members.all.filter(
      (member) =>
        !threadMemberIds.has(member.id) &&
        !!parent &&
        member.canViewChannel(parent)
    ) ?? [];

  const query = search.trim().toLowerCase();
  const members = query
    ? eligibleMembers.filter(
        (member) =>
          member.displayName.toLowerCase().includes(query) ||
          member.user?.username.toLowerCase().includes(query)
      )
    : eligibleMembers;

  const atSelectionLimit = userIds.length >= MAX_THREAD_MEMBERS_AT_ONCE;

  const toggleUserId = (userId: string) => {
    setUserIds((previous) => {
      if (previous.includes(userId))
        return previous.filter((selectedId) => selectedId !== userId);
      if (previous.length >= MAX_THREAD_MEMBERS_AT_ONCE) return previous;
      return [...previous, userId];
    });
  };

  const { mutate: addMembers, isPending } = useMutation({
    mutationKey: ["add-thread-members", thread.id, userIds],
    mutationFn: async () => {
      for (const userId of userIds)
        await app.channels.addThreadMember(thread.id, userId);
    },
    onSuccess: () => {
      toast.success(t("threads.addMembersSuccess"));
      closeModal();
    },
    onError: (error) => toast.error(errorMessage(error, t("threads.failed"))),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: threadMembersQueryKey(thread.id)
      })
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
            {t("threads.addMembers")}
          </Typography>
          <Typography level="body-sm" textColor="secondary">
            {t("threads.addMembersDescription", {
              max: MAX_THREAD_MEMBERS_AT_ONCE,
              name: thread.name ?? ""
            })}
          </Typography>
        </Stack>

        <InputDefault
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("threads.addMembersSearch")}
          startDecorator={<MagnifyingGlassIcon />}
        />

        <Stack
          direction="column"
          spacing={1.25}
          flex={1}
          minHeight={0}
          overflow="auto"
        >
          {!isLoading && eligibleMembers.length === 0 && (
            <Typography level="body-sm" textColor="secondary">
              {t("threads.addMembersNoEligible")}
            </Typography>
          )}

          {eligibleMembers.length > 0 && members.length === 0 && (
            <Typography level="body-sm" textColor="secondary">
              {t("threads.addMembersEmptySearch")}
            </Typography>
          )}

          {!isLoading &&
            members.map((member) => {
              const selected = userIds.includes(member.id);
              const disabled = !selected && atSelectionLimit;

              return (
                <Stack
                  key={member.id}
                  onClick={() => !disabled && toggleUserId(member.id)}
                  p={2.5}
                  borderRadius={8}
                  css={{
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.5 : 1,
                    "&:hover": disabled
                      ? undefined
                      : {
                          background: dynamicElevation(theme.colors.surface, 6)
                        }
                  }}
                  alignItems="center"
                  direction="row"
                  spacing={2.5}
                >
                  <Checkbox
                    onClick={(event) => event.stopPropagation()}
                    onChange={() => !disabled && toggleUserId(member.id)}
                    checked={selected}
                    disabled={disabled}
                    value={member.id}
                  />
                  <UserAvatar user={member.user} member={member} size={36} />
                  <Stack direction="column" spacing={0.25}>
                    <Typography fontWeight={500}>
                      {member.displayName}
                    </Typography>
                    <Typography level="body-xs" textColor="secondary">
                      @{member.user?.username}
                    </Typography>
                  </Stack>
                </Stack>
              );
            })}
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
        <Button
          size="lg"
          expand
          color="neutral"
          disabled={isPending}
          onClick={() => closeModal()}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          size="lg"
          expand
          color="primary"
          disabled={userIds.length === 0 || isPending}
          onClick={() => addMembers()}
        >
          {userIds.length > 0
            ? t("threads.addMembersButton", { count: userIds.length })
            : tCommon("add")}
        </Button>
      </Paper>
    </Paper>
  );
});
