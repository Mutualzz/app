import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsScrollParent } from "@components/Settings/SettingsScroll.context";
import { ListSkeleton } from "@components/Skeletons";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { InputDefault, Stack, Typography } from "@mutualzz/ui-web";
import { ROLE_MEMBERS_PAGE_SIZE } from "@mutualzz/validators";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { FetchedSpaceMember } from "@stores/SpaceMember.store";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { Virtuoso } from "react-virtuoso";
import { invalidateRoleMembers, roleMembersKey } from "./roleMembers";
import { SpaceRoleEditAddMembers } from "./SpaceRoleEditAddMembers";

interface Props {
  space: Space;
  role: Role;
  canEdit: boolean;
}

interface RoleMembersPage {
  members: FetchedSpaceMember[];
  hasMore: boolean;
}

interface RoleMemberRowProps extends Props {
  userId: string;
}

const SEARCH_DELAY_MS = 300;
const MAX_QUERY_LENGTH = 32;

const truncated = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

const RoleMemberRow = observer(
  ({ space, role, canEdit, userId }: RoleMemberRowProps) => {
    const { t } = useTranslation("space");
    const queryClient = useQueryClient();
    const member = space.members.get(userId);
    const canRemove =
      canEdit &&
      !!member &&
      !!space.members.me?.canManageMember(member, "ManageRoles");

    const { mutate: removeMember, isPending } = useMutation({
      mutationKey: ["remove-role-member", role.id, userId],
      mutationFn: async () => member?.removeRole(role),
      onError: () => toast.error(t("roles.members.removeFailed")),
      onSettled: () => invalidateRoleMembers(queryClient, space.id, role.id)
    });

    return (
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={3}
        px={4}
        py={2}
        minHeight={52}
      >
        {member && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={2.5}
            minWidth={0}
            flex={1}
          >
            <UserAvatar user={member.user} member={member} size={36} />
            <Stack direction="column" minWidth={0}>
              <Typography level="body-md" fontWeight={500} css={truncated}>
                {member.displayName}
              </Typography>
              <Typography level="body-xs" textColor="muted" css={truncated}>
                @{member.user?.username}
              </Typography>
            </Stack>
          </Stack>
        )}
        {canRemove && (
          <Tooltip content={t("roles.members.removeFromRole")} placement="top">
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              aria-label={t("roles.members.removeFromRole")}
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

export const SpaceRoleEditManageMembers = observer(
  ({ space, role, canEdit }: Props) => {
    const { t } = useTranslation("space");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const { openModal } = useModal();
    const scrollParent = useSettingsScrollParent();
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    useEffect(() => {
      const timer = setTimeout(
        () => setSearch(searchInput.trim().slice(0, MAX_QUERY_LENGTH).trim()),
        SEARCH_DELAY_MS
      );
      return () => clearTimeout(timer);
    }, [searchInput]);

    const membersQuery = useInfiniteQuery({
      queryKey: [...roleMembersKey(space.id, role.id), search],
      queryFn: async ({ pageParam }) => {
        const page = await app.rest.get<RoleMembersPage>(
          `/spaces/${space.id}/roles/${role.id}/members`,
          { offset: pageParam, ...(search ? { q: search } : {}) }
        );

        space.members.receive(page.members);
        return {
          userIds: page.members.map((member) => member.userId),
          hasMore: page.hasMore
        };
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage, _pages, lastOffset) =>
        lastPage.hasMore ? lastOffset + ROLE_MEMBERS_PAGE_SIZE : undefined
    });

    const userIds = [
      ...new Set(membersQuery.data?.pages.flatMap((page) => page.userIds))
    ].filter(
      (userId) => space.members.peek(userId)?.roles.has(role.id) ?? true
    );

    const emptyLabel = search
      ? t("roles.members.emptySearch")
      : t("roles.members.emptyAssigned");

    return (
      <Stack direction="column" spacing={3}>
        <Stack direction="row" alignItems="center" spacing={3}>
          <InputDefault
            type="text"
            placeholder={t("roles.members.searchPlaceholder")}
            aria-label={t("roles.members.searchPlaceholder")}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            startDecorator={<MagnifyingGlassIcon />}
            fullWidth
          />
          {canEdit && (
            <Button
              css={{ flexShrink: 0 }}
              onClick={() =>
                openModal(
                  "add-members-roles",
                  <SpaceRoleEditAddMembers role={role} />
                )
              }
            >
              {t("actions.addMembers")}
            </Button>
          )}
        </Stack>

        <SettingsCard px={0} py={2} spacing={0} overflow="hidden">
          {membersQuery.isLoading && (
            <Stack direction="column" px={4} py={2}>
              <ListSkeleton
                label={tChat("loading")}
                count={4}
                leading="avatar"
              />
            </Stack>
          )}
          {!membersQuery.isLoading && userIds.length === 0 && (
            <Typography
              level="body-sm"
              textColor="muted"
              textAlign="center"
              py={6}
            >
              {membersQuery.error?.message ?? emptyLabel}
            </Typography>
          )}
          {userIds.length > 0 && scrollParent && (
            <Virtuoso
              customScrollParent={scrollParent}
              data={userIds}
              computeItemKey={(_, userId) => userId}
              increaseViewportBy={300}
              endReached={() => {
                if (
                  membersQuery.hasNextPage &&
                  !membersQuery.isFetchingNextPage
                )
                  void membersQuery.fetchNextPage();
              }}
              itemContent={(_, userId) => (
                <RoleMemberRow
                  space={space}
                  role={role}
                  canEdit={canEdit}
                  userId={userId}
                />
              )}
            />
          )}
        </SettingsCard>
      </Stack>
    );
  }
);
