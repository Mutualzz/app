import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { ContextMenu } from "@components/ContextMenu";
import { type Channel } from "@stores/objects/Channel";
import { ContextItem } from "@components/ContextItem";
import { OverlayPinContextItem } from "./OverlayPinContextItem";
import { Divider } from "@mutualzz/ui-web";
import { NotePencilIcon, SignOutIcon, TrashIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { GroupDMEditModal } from "@components/DMChannel/GroupDMEditModal";
import { ChannelNotificationSettingsMenu } from "@components/Channel/ChannelNotificationSettingsMenu";
import { useTranslation } from "react-i18next";
import { Fragment, type ReactNode } from "react";

interface Props {
  channel: Channel;
}

export const GroupDMContextMenu = observer(({ channel }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { openModal } = useModal();
  const { t } = useTranslation("chat");

  const readState = app.readStates.get(channel.id);
  const isOwner = !!channel.ownerId && channel.ownerId === app.account?.id;

  const onLeft = () => {
    navigate({ to: "/@me", replace: true });
    app.channels.remove(channel.id);
  };

  const { mutate: leaveGroup, isPending: isLeaving } = useMutation({
    mutationKey: ["leave-group-dm", channel.id],
    mutationFn: () => app.channels.leaveGroupDM(channel.id),
    onSuccess: onLeft
  });

  const { mutate: deleteGroup, isPending: isDeleting } = useMutation({
    mutationKey: ["delete-group-dm", channel.id],
    mutationFn: () => app.channels.deleteGroupDM(channel.id),
    onSuccess: onLeft
  });

  const isPending = isLeaving || isDeleting;

  const readGroup = readState && (
    <>
      <ContextItem
        onClick={() => readState.ack()}
        disabled={!readState.isUnread}
      >
        {t("contextMenu.markAsRead")}
      </ContextItem>
      <ChannelNotificationSettingsMenu channel={channel} />
      <OverlayPinContextItem channelId={channel.id} />
    </>
  );

  const manageGroup = isOwner && (
    <ContextItem
      onClick={() =>
        openModal(
          `edit-group-dm-${channel.id}`,
          <GroupDMEditModal channel={channel} />
        )
      }
      endDecorator={<NotePencilIcon weight="fill" />}
    >
      {t("contextMenu.editGroup")}
    </ContextItem>
  );

  const dangerGroup = (
    <>
      <ContextItem
        onClick={() => leaveGroup()}
        disabled={isPending}
        color="danger"
        endDecorator={<SignOutIcon weight="fill" />}
      >
        {t("contextMenu.leaveGroup")}
      </ContextItem>
      {isOwner && (
        <ContextItem
          onClick={() => deleteGroup()}
          disabled={isPending}
          color="danger"
          endDecorator={<TrashIcon weight="fill" />}
        >
          {t("contextMenu.deleteGroup")}
        </ContextItem>
      )}
    </>
  );

  const menuGroups: ReactNode[] = [readGroup, manageGroup, dangerGroup].filter(
    Boolean
  );

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={`group-dm-${channel.id}`}
      key={channel.id}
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
