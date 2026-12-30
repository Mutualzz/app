import { MemberNicknameModal } from "@components/Modals/MemberNicknameModal";
import { observer } from "mobx-react-lite";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { ContextMenu } from "@components/ContextMenu";
import { isBotUser } from "@utils/botUser";
import { useAddBot } from "@hooks/useAddBot";
import { useAppStore } from "@hooks/useStores";
import { ContextSubmenu } from "@components/ContextSubmenu";
import type { Role } from "@stores/objects/Role";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { Checkbox, Divider, Slider, Stack, Typography } from "@mutualzz/ui-web";
import { Fragment, useEffect, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@components/Button";
import { useModal } from "@contexts/Modal.context";
import { SpaceSettingsModal } from "@components/SpaceSettings/SpaceSettingsModal";
import { BotCommandsSubmenu } from "@components/Commands/BotCommandsSubmenu";
import { ContextItem } from "@components/ContextItem";
import { OverlayPinContextItem } from "./OverlayPinContextItem";
import { useNavigate } from "@tanstack/react-router";
import { ContextRoleItem } from "@components/ContextMenu/ContextRoleItem";
import { type User } from "@stores/objects/User";
import { toast } from "react-toastify";
import { MemberKick } from "@components/Modals/MemberKick";
import { MemberBan } from "@components/Modals/MemberBan";
import { MemberTimeout } from "@components/Modals/MemberTimeout";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import {
  ArrowLeftIcon,
  FlagIcon,
  LinkIcon,
  UserMinusIcon
} from "@phosphor-icons/react";
import { buildProfileUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { type AccountStore } from "@stores/Account.store";
import { Snowflake } from "@mutualzz/client";
import { ApplicationCommandType, InviteType } from "@mutualzz/types";
import { useTranslation } from "react-i18next";
import {
  canGiveRole,
  getHierarchyContext
} from "@components/SpaceSettings/pages/people/roles/roleHierarchy.utils";

interface Props {
  user: User | AccountStore;
  space?: Space;
  member?: SpaceMember;
  insideDMs?: boolean;
}

export const UserContextMenu = observer(
  ({ user, space, member, insideDMs }: Props) => {
    const app = useAppStore();
    const navigate = useNavigate();
    const { t } = useTranslation("chat");
    const { t: tAuth } = useTranslation("auth");
    const { t: tSpace } = useTranslation("space");
    const me = space?.members.me;
    const { openModal } = useModal();
    const { clearMenu } = useMenu();

    const isSelf = app.account?.id === user.id;

    const copyProfileLink = async () => {
      await copyText(buildProfileUrl(user.username));
      toast.success(tSpace("invites.copiedToClipboard"));
      clearMenu();
    };

    const isViewerStaff = app.account?.isStaff ?? false;

    useEffect(() => {
      if (isSelf) return;
      void app.users.resolve(user.id);
    }, [app.users, isSelf, user.id]);

    const isBot = isBotUser(user);
    const { canAddBot, openAddPage } = useAddBot(user.id, isBot);
    const moderationName = isBot
      ? member?.user?.displayName
      : member?.user?.username;
    const cannotDm = "viewerCanDm" in user && user.viewerCanDm === false;

    const activeChannel = app.channels.active;
    const isActiveGroupDM = activeChannel?.isGroupDM ?? false;
    const isGroupDMOwner =
      isActiveGroupDM &&
      !!activeChannel?.ownerId &&
      activeChannel.ownerId === app.account?.id;
    const canRemoveFromGroup = isActiveGroupDM && isGroupDMOwner && !isSelf;

    const canManageRoles = member
      ? (me?.canManageMember(member, "ManageRoles") ?? false)
      : false;
    const canManageNickname = member
      ? (me?.canManageMember(member, "ManageNicknames") ?? false)
      : false;
    const canKickMember = member
      ? (me?.canManageMember(member, "KickMembers") ?? false)
      : false;
    const canBanMember = member
      ? (me?.canManageMember(member, "BanMembers") ?? false)
      : false;
    const canTimeOutMember = member
      ? (me?.canTimeOutMember(member) ?? false)
      : false;

    const canMuteMembers = me?.hasPermission("MuteMembers") ?? false;
    const canDeafenMembers = me?.hasPermission("DeafenMembers") ?? false;
    const canDisconnectMembers = me?.hasPermission("MoveMembers");

    const voiceState =
      space && member
        ? app.voiceStates.getBySpace(member.userId, space.id)
        : null;

    const isSharingScreen = !isSelf && app.voice.isUserScreenSharing(user.id);
    const isWatchingStream = app.voice.isWatchingScreenShare(user.id);
    const streamVolume = app.voice.getScreenStreamVolume(user.id);
    const streamMuted = app.voice.isScreenStreamMuted(user.id);
    const userVoiceVolume = app.voice.getUserVoiceVolume(user.id);
    const userVoiceMuted = app.voice.isUserVoiceMuted(user.id);
    const userSoundboardMuted = app.voice.isUserSoundboardMuted(user.id);
    const userVoiceChannelId = app.voiceStates.get(user.id)?.channelId;
    const inSameVoiceChannel =
      Boolean(userVoiceChannelId) &&
      userVoiceChannelId === app.voice.currentChannelId;

    const relationship = app.relationships.getForMe(user.id);
    const isBlocked = relationship?.isBlocked ?? false;
    const isFriend = relationship?.isFriend ?? false;
    const isIncomingRequest = relationship?.isIncomingRequest ?? false;
    const isOutgoingRequest = relationship?.isOutgoingRequest ?? false;

    const meId = app.account?.id;
    const iBlockedThem = isBlocked && relationship?.userId === meId;
    const theyBlockedMe = isBlocked && relationship?.userId !== meId;

    const dmChannel = insideDMs
      ? app.channels.getDMChannel(meId!, user.id)
      : null;
    const readState = dmChannel ? app.readStates.get(dmChannel.id) : null;

    const { mutate: openDm, isPending: openingDm } = useMutation({
      mutationKey: ["open-dm", user.id],
      mutationFn: async () => (user ? app.channels.openDM(user.id) : null),
      onSuccess: (channel) => {
        if (channel)
          navigate({
            to: `/@me/${channel.id}`,
            replace: true
          });
      }
    });

    const { mutate: closeDm, isPending: closingDm } = useMutation({
      mutationKey: ["close-dm", user.id],
      mutationFn: async () => {
        if (!user || !app.account) return null;

        const channel = app.channels.getDMChannel(app.account.id, user.id);
        if (!channel) return null;

        return app.channels.closeDM(channel.id);
      },
      onSuccess: () => {
        clearMenu();
      }
    });

    const { mutate: removeFromGroup, isPending: removingFromGroup } =
      useMutation({
        mutationKey: ["remove-group-dm-recipient", activeChannel?.id, user.id],
        mutationFn: async () => {
          if (!activeChannel) return null;
          return app.channels.removeGroupDMRecipient(activeChannel.id, user.id);
        },
        onSuccess: () => clearMenu()
      });

    const { mutate: createRole, isPending: creatingRole } = useMutation({
      mutationKey: ["create-role", space?.id],
      mutationFn: async () => (space ? space.roles.create() : null),
      onSuccess: (role) => {
        if (!space || !role) return;
        space.roles.add(role);

        openModal(
          "space-settings",
          <SpaceSettingsModal space={space} redirectTo="roles" />
        );

        clearMenu();
      }
    });

    const { mutate: moderateMember, isPending: moderating } = useMutation({
      mutationKey: ["moderate-member", member?.id],
      mutationFn: async (action: "mute" | "deafen" | "disconnect") => {
        if (!space || !member) return null;
        const body: Record<string, boolean> = {};

        if (action === "mute") body.spaceMute = !voiceState?.spaceMute;
        else if (action === "deafen") body.spaceDeaf = !voiceState?.spaceDeaf;
        else if (action === "disconnect") {
          body.disconnect = true;
          clearMenu();
        }

        return app.rest.patch(
          `/spaces/${space.id}/members/${member.id}/voice`,
          body
        );
      }
    });

    const { mutate: removeTimeout, isPending: removingTimeout } = useMutation({
      mutationKey: ["member-timeout-remove", space?.id, member?.id],
      mutationFn: async () => {
        if (!member) return;
        await member.updateTimeout(null);
      },
      onSuccess: () => {
        toast.success(
          tSpace("moderation.timeoutRemoved", {
            name: member?.user?.displayName ?? member?.user?.username ?? ""
          })
        );
      },
      onError: (error: Error) => {
        toast.error(error.message);
      }
    });

    const { mutate: toggleRole, isPending: togglingRole } = useMutation({
      mutationKey: ["toggle-member-role", member?.id],
      mutationFn: async (role: Role) => {
        if (!canManageRoles)
          throw new Error(tSpace("roles.hierarchy.cantManageMember"));

        if (!member) return null;

        if (hierarchyContext && !canGiveRole(hierarchyContext, role)) {
          throw new Error(tSpace("roles.hierarchy.cantAssign"));
        }

        if (member.roles.has(role.id)) return member.removeRole(role);

        return member.addRole(role);
      },
      onError: (error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : tSpace("roles.hierarchy.failedUpdateRole")
        );
      }
    });

    const { mutate: addFriend, isPending: addingFriend } = useMutation({
      mutationKey: ["add-friend", user.id],
      mutationFn: async () => app.relationships.sendFriendRequest(user.id),
      onSuccess: (rel) => {
        if (rel) app.relationships.update(rel);
        clearMenu();
      },
      onError: (err) => {
        toast.error(err.message);
      }
    });

    const { mutate: acceptFriend, isPending: acceptingFriend } = useMutation({
      mutationKey: ["accept-friend", user.id],
      mutationFn: async () => app.relationships.acceptFriendRequest(user.id),
      onSuccess: (rel) => {
        if (rel) app.relationships.update(rel);
        clearMenu();
      }
    });

    const { mutate: declineFriend, isPending: decliningFriend } = useMutation({
      mutationKey: ["decline-friend", user.id],
      mutationFn: async () => app.relationships.declineFriendRequest(user.id),
      onSuccess: () => {
        if (app.account?.id) app.relationships.remove(app.account.id, user.id);
        clearMenu();
      }
    });

    const { mutate: removeFriend, isPending: removingFriend } = useMutation({
      mutationKey: ["remove-friend", user.id],
      mutationFn: async () => app.relationships.removeFriend(user.id),
      onSuccess: () => {
        if (app.account?.id) app.relationships.remove(app.account.id, user.id);
        clearMenu();
      }
    });

    const { mutate: blockUser, isPending: blockingUser } = useMutation({
      mutationKey: ["block-user", user.id],
      mutationFn: async () => app.relationships.blockUser(user.id),
      onSuccess: (rel) => {
        if (rel) app.relationships.update(rel);
        clearMenu();
      }
    });

    const { mutate: unblockUser, isPending: unblockingUser } = useMutation({
      mutationKey: ["unblock-user", user.id],
      mutationFn: async () => app.relationships.unblockUser(user.id),
      onSuccess: () => {
        if (app.account?.id) app.relationships.remove(app.account.id, user.id);
        clearMenu();
      }
    });

    const { mutate: inviteToSpace, isPending: invitingToSpace } = useMutation({
      mutationKey: ["invite-user-to-space", user.id],
      mutationFn: async (target: Space) => {
        const invite = await target.createInvite();
        const channel = await app.channels.openDM(user.id);
        await channel.sendMessage({
          content: "",
          nonce: Snowflake.generate(),
          codedLinks: [{ type: InviteType.Space, code: invite.code }]
        });
      },
      onSuccess: () => {
        toast.success(
          t("contextMenu.inviteSent", { displayName: user.displayName })
        );
        clearMenu();
      },
      onError: () => {
        toast.error(t("contextMenu.inviteSendFailed"));
      }
    });

    const invitableSpaces = isSelf
      ? []
      : app.spaces.positioned.filter(
          (s) =>
            s.members.me?.hasPermission("CreateInvites") &&
            !s.members.get(user.id)
        );

    const hierarchyContext =
      space && me ? getHierarchyContext(space, me) : null;

    const manageableRoles =
      canManageRoles && hierarchyContext && space
        ? space.roles.byHierarchy.filter((role) =>
            canGiveRole(hierarchyContext, role)
          )
        : [];

    const lockedMemberRoles =
      canManageRoles && hierarchyContext && member && space
        ? space.roles.byHierarchy.filter(
            (role) =>
              member.roles.has(role.id) && !canGiveRole(hierarchyContext, role)
          )
        : [];

    const visibleRoleCount = manageableRoles.length + lockedMemberRoles.length;

    const assignedRoles = member
      ? space?.roles.byHierarchy.filter((role) => member.roles.has(role.id))
      : [];

    const hasVoiceModeration =
      !!voiceState &&
      (canMuteMembers || canDeafenMembers || !!canDisconnectMembers);
    const hasMemberModeration =
      !isSelf && (canKickMember || canBanMember || canTimeOutMember);

    const openProfile = () => {
      clearMenu();
      navigate({
        to: "/users/$username",
        params: { username: user.username },
        search: member ? { spaceId: member.spaceId } : {}
      });
    };

    const readGroup = readState && (
      <>
        <ContextItem
          onClick={() => readState.ack()}
          disabled={!readState.isUnread}
        >
          {t("contextMenu.markAsRead")}
        </ContextItem>
        <ContextItem
          onClick={() => void readState.setMuted(!readState.isMuted)}
        >
          {readState.isMuted
            ? t("contextMenu.unmuteNotifications")
            : t("contextMenu.muteNotifications")}
        </ContextItem>
        {dmChannel && <OverlayPinContextItem channelId={dmChannel.id} />}
      </>
    );

    const profileGroup = isBot ? (
      canAddBot && (
        <ContextItem onClick={openAddPage}>{tSpace("addBot.add")}</ContextItem>
      )
    ) : (
      <>
        <ContextItem onClick={openProfile}>
          {t("contextMenu.viewProfile")}
        </ContextItem>
        {!isSelf && !insideDMs && (
          <ContextItem
            onClick={() => openDm()}
            disabled={openingDm || iBlockedThem || theyBlockedMe || cannotDm}
          >
            {t("contextMenu.message")}
          </ContextItem>
        )}
        {isSelf && (
          <ContextItem
            onClick={() => {
              clearMenu();
              navigate({ to: "/profile" });
            }}
          >
            {t("contextMenu.editProfile")}
          </ContextItem>
        )}
        {isSelf && space && member && (
          <ContextItem
            onClick={() => {
              clearMenu();
              navigate({
                to: "/profile",
                search: { spaceId: space.id }
              });
            }}
          >
            {tSpace("spaceProfile.menuEdit")}
          </ContextItem>
        )}
        <ContextItem
          onClick={() => void copyProfileLink()}
          endDecorator={<LinkIcon weight="fill" />}
        >
          {t("contextMenu.copyProfileLink")}
        </ContextItem>
        {activeChannel &&
          !activeChannel.spaceId &&
          activeChannel.recipientIds?.includes(user.id) && (
            <BotCommandsSubmenu
              channel={activeChannel}
              type={ApplicationCommandType.User}
              targetId={user.id}
              arrow={<ArrowLeftIcon />}
            />
          )}
      </>
    );

    const voiceGroup = !isSelf && inSameVoiceChannel && (
      <>
        <ContextItem
          variant="plain"
          closeOnClick={false}
          style={{ flex: 0 }}
          size="sm"
          onClick={() => app.voice.toggleUserVoiceMuted(user.id)}
        >
          <Stack justifyContent="space-between" flex={1} alignItems="center">
            <Typography level="body-xs">
              {t("voice.controls.muteUser")}
            </Typography>
            <Checkbox
              color="neutral"
              checked={userVoiceMuted}
              onClick={(event) => {
                event.stopPropagation();
                app.voice.toggleUserVoiceMuted(user.id);
              }}
            />
          </Stack>
        </ContextItem>
        <ContextItem
          variant="plain"
          closeOnClick={false}
          style={{ flex: 0 }}
          size="sm"
          onClick={() => app.voice.toggleUserSoundboardMuted(user.id)}
        >
          <Stack justifyContent="space-between" flex={1} alignItems="center">
            <Typography level="body-xs">
              {t("voice.controls.muteSoundboard")}
            </Typography>
            <Checkbox
              color="neutral"
              checked={userSoundboardMuted}
              onClick={(event) => {
                event.stopPropagation();
                app.voice.toggleUserSoundboardMuted(user.id);
              }}
            />
          </Stack>
        </ContextItem>
        <ContextItem
          variant="plain"
          closeOnClick={false}
          style={{ flex: 0, minWidth: 220 }}
          size="sm"
        >
          <Stack direction="column" spacing={1} width="100%">
            <Stack justifyContent="space-between" alignItems="center">
              <Typography level="body-xs">
                {t("voice.controls.userVolume")}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {userVoiceVolume}%
              </Typography>
            </Stack>
            <Slider
              min={0}
              max={200}
              color="neutral"
              value={userVoiceVolume}
              disabled={userVoiceMuted}
              onChange={(_, value) => {
                if (typeof value === "number") {
                  app.voice.setUserVoiceVolume(user.id, value);
                }
              }}
            />
          </Stack>
        </ContextItem>
        {isSharingScreen &&
          (!isWatchingStream ? (
            <ContextItem
              onClick={() => {
                void app.voice.watchScreenShare(user.id).catch((error) => {
                  console.error("watchScreenShare failed", error);
                  toast.error(t("voice.errors.watchStreamFailed"));
                });
                clearMenu();
              }}
            >
              {t("voice.watchStream")}
            </ContextItem>
          ) : (
            <>
              <ContextItem
                onClick={() => {
                  app.voice.stopWatchingScreenShare(user.id);
                  clearMenu();
                }}
              >
                {t("voice.stopWatching")}
              </ContextItem>
              <ContextSubmenu
                arrow={<ArrowLeftIcon />}
                label={t("contextMenu.stream")}
              >
                <ContextItem
                  variant="plain"
                  closeOnClick={false}
                  style={{ flex: 0 }}
                  size="sm"
                  onClick={() => app.voice.toggleScreenStreamMuted(user.id)}
                >
                  <Stack
                    justifyContent="space-between"
                    flex={1}
                    alignItems="center"
                  >
                    <Typography level="body-xs">
                      {t("voice.controls.muteStream")}
                    </Typography>
                    <Checkbox
                      color="neutral"
                      checked={streamMuted}
                      onClick={(event) => {
                        event.stopPropagation();
                        app.voice.toggleScreenStreamMuted(user.id);
                      }}
                    />
                  </Stack>
                </ContextItem>
                <ContextItem
                  variant="plain"
                  closeOnClick={false}
                  style={{ flex: 0, minWidth: 220 }}
                  size="sm"
                >
                  <Stack direction="column" spacing={1} width="100%">
                    <Stack justifyContent="space-between" alignItems="center">
                      <Typography level="body-xs">
                        {t("voice.controls.streamVolume")}
                      </Typography>
                      <Typography level="body-xs" textColor="muted">
                        {streamVolume}%
                      </Typography>
                    </Stack>
                    <Slider
                      min={0}
                      max={200}
                      color="neutral"
                      value={streamVolume}
                      disabled={streamMuted}
                      onChange={(_, value) => {
                        if (typeof value === "number") {
                          app.voice.setScreenStreamVolume(user.id, value);
                        }
                      }}
                    />
                  </Stack>
                </ContextItem>
              </ContextSubmenu>
            </>
          ))}
      </>
    );

    const socialGroup = !isSelf && !isBot && (
      <>
        <ContextSubmenu
          elevation={app.settings?.preferEmbossed ? 5 : 1}
          arrow={<ArrowLeftIcon />}
          label={t("contextMenu.inviteToSpace")}
          disabled={iBlockedThem || theyBlockedMe || cannotDm}
          style={{ maxHeight: "15rem", overflowY: "auto" }}
        >
          {invitableSpaces.length === 0 ? (
            <Typography level="body-sm" px={2} py={1}>
              {t("contextMenu.noSpacesToInvite")}
            </Typography>
          ) : (
            invitableSpaces.map((invitableSpace) => (
              <ContextItem
                key={invitableSpace.id}
                onClick={() => inviteToSpace(invitableSpace)}
                disabled={invitingToSpace}
              >
                {invitableSpace.name}
              </ContextItem>
            ))
          )}
        </ContextSubmenu>

        {!isFriend && !isIncomingRequest && !isOutgoingRequest && (
          <ContextItem
            onClick={() => addFriend()}
            disabled={addingFriend || iBlockedThem}
          >
            {tAuth("invite.addFriend")}
          </ContextItem>
        )}

        {isIncomingRequest && (
          <>
            <ContextItem
              onClick={() => acceptFriend()}
              disabled={acceptingFriend || iBlockedThem}
            >
              {t("contextMenu.acceptFriendRequest")}
            </ContextItem>
            <ContextItem
              onClick={() => declineFriend()}
              disabled={decliningFriend || iBlockedThem}
            >
              {t("contextMenu.declineFriendRequest")}
            </ContextItem>
          </>
        )}

        {isOutgoingRequest && (
          <ContextItem
            onClick={() => declineFriend()}
            disabled={decliningFriend || iBlockedThem}
          >
            {t("contextMenu.cancelFriendRequest")}
          </ContextItem>
        )}

        {isFriend && (
          <ContextItem
            onClick={() => removeFriend()}
            disabled={removingFriend || iBlockedThem}
          >
            {t("contextMenu.removeFriend")}
          </ContextItem>
        )}

        {insideDMs && (
          <ContextItem onClick={() => closeDm()} disabled={closingDm}>
            {t("contextMenu.closeDm")}
          </ContextItem>
        )}

        {canRemoveFromGroup && (
          <ContextItem
            onClick={() => removeFromGroup()}
            disabled={removingFromGroup}
            color="danger"
            endDecorator={<UserMinusIcon weight="fill" />}
          >
            {t("contextMenu.removeFromGroup")}
          </ContextItem>
        )}
      </>
    );

    const spaceGroup = space && member && (
      <>
        {!isSelf && canManageNickname && (
          <ContextItem
            onClick={() => {
              clearMenu();
              openModal(
                `member-nickname-${space.id}-${member.userId}`,
                <MemberNicknameModal space={space} member={member} />
              );
            }}
          >
            {tSpace("spaceProfile.changeNickname")}
          </ContextItem>
        )}
        <ContextSubmenu
          elevation={app.settings?.preferEmbossed ? 5 : 1}
          arrow={<ArrowLeftIcon />}
          label={t("contextMenu.roles")}
          style={{
            height:
              visibleRoleCount === 0 && !canManageRoles ? "2.5rem" : "15rem",
            maxHeight: "15rem",
            overflowY: "auto"
          }}
        >
          {canManageRoles ? (
            visibleRoleCount === 0 ? (
              <Stack
                direction="column"
                justifyContent="center"
                alignItems="center"
                height="100%"
                spacing={1.25}
              >
                <Typography level="body-sm">
                  {t("contextMenu.noRolesToAssign")}
                </Typography>
                <Button
                  color="info"
                  size="sm"
                  onClick={() => createRole()}
                  disabled={creatingRole}
                >
                  {t("contextMenu.createRole")}
                </Button>
              </Stack>
            ) : (
              <>
                {lockedMemberRoles.map((role) => (
                  <ContextRoleItem
                    key={role.id}
                    role={role}
                    canManage={false}
                    hasRole
                    locked
                    toggleRole={toggleRole}
                    toggling={togglingRole}
                  />
                ))}
                {manageableRoles.map((role) => (
                  <ContextRoleItem
                    key={role.id}
                    role={role}
                    canManage={canManageRoles}
                    hasRole={member.roles.has(role.id)}
                    toggleRole={toggleRole}
                    toggling={togglingRole}
                  />
                ))}
              </>
            )
          ) : (assignedRoles?.length ?? 0) === 0 ? (
            <Stack
              direction="column"
              justifyContent="center"
              alignItems="center"
              height="100%"
            >
              <Typography level="body-sm">
                {t("contextMenu.noRolesAssigned")}
              </Typography>
            </Stack>
          ) : (
            assignedRoles?.map((role) => (
              <ContextRoleItem
                key={role.id}
                role={role}
                canManage={false}
                toggleRole={toggleRole}
                hasRole={member.roles.has(role.id)}
                toggling={togglingRole}
              />
            ))
          )}
        </ContextSubmenu>
        {activeChannel?.spaceId === space.id && (
          <BotCommandsSubmenu
            channel={activeChannel}
            type={ApplicationCommandType.User}
            targetId={user.id}
            arrow={<ArrowLeftIcon />}
          />
        )}
        {(hasVoiceModeration || hasMemberModeration) && (
          <ContextSubmenu
            arrow={<ArrowLeftIcon />}
            label={t("contextMenu.moderation")}
          >
            {voiceState && canMuteMembers && (
              <ContextItem
                variant="plain"
                disabled={moderating}
                onClick={() => moderateMember("mute")}
                closeOnClick={false}
                style={{ flex: 0 }}
                size="sm"
                color="danger"
              >
                <Stack
                  justifyContent="space-between"
                  flex={1}
                  alignItems="center"
                >
                  <Typography color="danger" variant="plain" level="body-xs">
                    {t("voice.moderation.spaceMuteToggle")}
                  </Typography>
                  <Checkbox
                    disabled={moderating}
                    color="neutral"
                    checked={voiceState.spaceMute}
                    onClick={(event) => {
                      event.stopPropagation();
                      moderateMember("mute");
                    }}
                  />
                </Stack>
              </ContextItem>
            )}
            {voiceState && canDeafenMembers && (
              <ContextItem
                variant="plain"
                disabled={moderating}
                onClick={() => moderateMember("deafen")}
                closeOnClick={false}
                style={{ flex: 0 }}
                size="sm"
                color="danger"
              >
                <Stack
                  justifyContent="space-between"
                  flex={1}
                  alignItems="center"
                >
                  <Typography color="danger" variant="plain" level="body-xs">
                    {t("voice.moderation.spaceDeafenToggle")}
                  </Typography>
                  <Checkbox
                    disabled={moderating}
                    color="neutral"
                    checked={voiceState.spaceDeaf}
                    onClick={(event) => {
                      event.stopPropagation();
                      moderateMember("deafen");
                    }}
                  />
                </Stack>
              </ContextItem>
            )}
            {voiceState && canDisconnectMembers && (
              <ContextItem
                variant="plain"
                disabled={moderating}
                onClick={() => moderateMember("disconnect")}
                style={{ flex: 0 }}
                size="sm"
                color="danger"
              >
                {t("voice.connection.disconnect")}
              </ContextItem>
            )}
            {hasVoiceModeration && hasMemberModeration && (
              <Divider css={{ opacity: 0.5 }} />
            )}
            {canTimeOutMember &&
              (member.isTimedOut ? (
                <ContextItem
                  variant="plain"
                  style={{ flex: 0 }}
                  size="sm"
                  color="danger"
                  disabled={removingTimeout}
                  onClick={() => removeTimeout()}
                >
                  {t("contextMenu.removeTimeout")}
                </ContextItem>
              ) : (
                <ContextItem
                  variant="plain"
                  style={{ flex: 0 }}
                  size="sm"
                  color="danger"
                  onClick={() => {
                    openModal(
                      `timeout-member-${member.id}`,
                      <MemberTimeout member={member} />
                    );
                  }}
                >
                  {t("contextMenu.timeoutMember", {
                    username: moderationName
                  })}
                </ContextItem>
              ))}
            {!isSelf && canKickMember && (
              <ContextItem
                variant="plain"
                style={{ flex: 0 }}
                size="sm"
                color="danger"
                onClick={() => {
                  openModal(
                    `kick-member-${member.id}`,
                    <MemberKick space={space} member={member} />
                  );
                }}
              >
                {t("contextMenu.kickMember", {
                  username: moderationName
                })}
              </ContextItem>
            )}
            {!isSelf && canBanMember && (
              <ContextItem
                variant="plain"
                style={{ flex: 0 }}
                size="sm"
                color="danger"
                onClick={() => {
                  openModal(
                    `ban-member-${member.id}`,
                    <MemberBan space={space} member={member} />
                  );
                }}
              >
                {t("contextMenu.banMember", {
                  username: moderationName
                })}
              </ContextItem>
            )}
          </ContextSubmenu>
        )}
      </>
    );

    const safetyGroup = !isSelf && (
      <>
        {iBlockedThem ? (
          <ContextItem onClick={() => unblockUser()} disabled={unblockingUser}>
            {t("contextMenu.unblock")}
          </ContextItem>
        ) : (
          <ContextItem onClick={() => blockUser()} disabled={blockingUser}>
            {t("contextMenu.block")}
          </ContextItem>
        )}
        <ContextItem
          color="danger"
          endDecorator={<FlagIcon weight="fill" />}
          onClick={() => {
            openModal(
              `report-user-${user.id}`,
              <ReportContentModal
                targetType="user"
                targetId={user.id}
                contentLabel={t("contextMenu.reportAccount")}
                modalId={`report-user-${user.id}`}
              />
            );
            clearMenu();
          }}
        >
          {t("contextMenu.reportUser")}
        </ContextItem>
      </>
    );

    const staffGroup = isViewerStaff && !isSelf && (
      <ContextItem
        onClick={() => {
          clearMenu();
          navigate({
            to: "/staff/users/$userId",
            params: { userId: user.id }
          });
        }}
      >
        {t("contextMenu.openInStaffPanel")}
      </ContextItem>
    );

    const menuGroups: ReactNode[] = [
      readGroup,
      profileGroup,
      voiceGroup,
      socialGroup,
      spaceGroup,
      safetyGroup,
      staffGroup
    ].filter(Boolean);

    const id = generateMenuIDs.user(user.id, space?.id);

    return (
      <ContextMenu
        id={id}
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        key={id}
      >
        {menuGroups.map((group, index) => (
          <Fragment key={index}>
            {index > 0 && <Divider css={{ opacity: 0.5 }} />}
            {group}
          </Fragment>
        ))}
      </ContextMenu>
    );
  }
);
