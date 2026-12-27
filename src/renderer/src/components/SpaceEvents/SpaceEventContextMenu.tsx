import { ContextItem } from "@components/ContextItem";
import { ContextMenu } from "@components/ContextMenu";
import { useModal } from "@contexts/Modal.context";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEventForUser,
  type HttpException,
  SpaceEventStatus
} from "@mutualzz/types";
import { Divider } from "@mutualzz/ui-web";
import {
  LinkIcon,
  PencilSimpleIcon,
  PlayIcon,
  StopIcon,
  TrashIcon,
  XCircleIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { buildSpaceEventUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { SpaceEventCancelConfirm } from "./SpaceEventCancelConfirm";
import { SpaceEventEditorModal } from "./SpaceEventEditorModal";
import {
  canManageSpaceEvent,
  canStartSpaceEventByHand,
  isSpaceEventLive
} from "./spaceEvents.utils";
import { useDeleteSpaceEvent, useSetSpaceEventStatus } from "./useSpaceEvents";

interface Props {
  space: Space;
  event: APISpaceEventForUser;
}

export const SpaceEventContextMenu = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { openModal } = useModal();
  const confirmDelete = useConfirmDelete();
  const canManage = canManageSpaceEvent(space, space.members.me, event);
  const { mutate: setStatus } = useSetSpaceEventStatus(space.id);
  const { mutateAsync: deleteEvent } = useDeleteSpaceEvent(space.id);

  const onError = (error: unknown) =>
    toast.error((error as HttpException).message || t("events.actionFailed"));

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={`space-event-${event.id}`}
      key={event.id}
    >
      {canManage && (
        <ContextItem
          endDecorator={<PencilSimpleIcon weight="fill" />}
          onClick={() =>
            openModal(
              `space-event-editor-${event.id}`,
              <SpaceEventEditorModal space={space} event={event} />
            )
          }
        >
          {t("events.edit")}
        </ContextItem>
      )}
      {canManage && canStartSpaceEventByHand(event) && (
        <ContextItem
          endDecorator={<PlayIcon weight="fill" />}
          onClick={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Active },
              { onError }
            )
          }
        >
          {t("events.start")}
        </ContextItem>
      )}
      {canManage && isSpaceEventLive(event) && (
        <ContextItem
          endDecorator={<StopIcon weight="fill" />}
          onClick={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Completed },
              { onError }
            )
          }
        >
          {t("events.end")}
        </ContextItem>
      )}
      <ContextItem
        endDecorator={<LinkIcon weight="bold" />}
        onClick={() =>
          copyText(buildSpaceEventUrl(space.id, event.id))
            .then(() => toast.success(t("events.linkCopied")))
            .catch(() => toast.error(t("events.actionFailed")))
        }
      >
        {t("events.copyLink")}
      </ContextItem>
      {canManage && (
        <>
          <Divider css={{ opacity: 0.5 }} />
          {event.status === SpaceEventStatus.Scheduled && (
            <ContextItem
              color="danger"
              endDecorator={<XCircleIcon weight="fill" />}
              onClick={() =>
                openModal(
                  `space-event-cancel-${event.id}`,
                  <SpaceEventCancelConfirm space={space} event={event} />
                )
              }
            >
              {t("events.cancel")}
            </ContextItem>
          )}
          <ContextItem
            color="danger"
            endDecorator={<TrashIcon weight="fill" />}
            onClick={({ event: clickEvent }) =>
              confirmDelete({
                event: clickEvent,
                modalId: `space-event-delete-${event.id}`,
                title: t("events.delete"),
                description: t("events.deleteBody", { name: event.name }),
                onConfirm: () =>
                  deleteEvent(event.id).catch((error) => {
                    onError(error);
                    throw error;
                  })
              })
            }
          >
            {t("events.delete")}
          </ContextItem>
        </>
      )}
    </ContextMenu>
  );
});
