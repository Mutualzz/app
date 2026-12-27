import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useMenu } from "@contexts/ContextMenu.context";
import {
  type APISpaceEventForUser,
  type HttpException,
  SpaceEventStatus
} from "@mutualzz/types";
import {
  CheckIcon,
  DotsThreeIcon,
  PlayIcon,
  StarIcon,
  StopIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  canManageSpaceEvent,
  canStartSpaceEventByHand,
  isSpaceEventLive
} from "./spaceEvents.utils";
import {
  useSetSpaceEventStatus,
  useToggleSpaceEventInterest
} from "./useSpaceEvents";

interface Props {
  space: Space;
  event: APISpaceEventForUser;
}

export const SpaceEventActions = observer(({ space, event }: Props) => {
  const { t } = useTranslation("space");
  const { openContextMenu } = useMenu();
  const canManage = canManageSpaceEvent(space, space.members.me, event);
  const { mutate: toggleInterest, isPending: toggling } =
    useToggleSpaceEventInterest(space.id);
  const { mutate: setStatus, isPending: changingStatus } =
    useSetSpaceEventStatus(space.id);

  const onError = (error: unknown) =>
    toast.error((error as HttpException).message || t("events.actionFailed"));

  return (
    <>
      {canManage && canStartSpaceEventByHand(event) && (
        <Button
          color="success"
          variant="soft"
          size="sm"
          startDecorator={<PlayIcon weight="fill" />}
          loading={changingStatus}
          onClick={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Active },
              { onError }
            )
          }
        >
          {t("events.start")}
        </Button>
      )}
      {canManage && isSpaceEventLive(event) && (
        <Button
          color="danger"
          variant="soft"
          size="sm"
          startDecorator={<StopIcon weight="fill" />}
          loading={changingStatus}
          onClick={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Completed },
              { onError }
            )
          }
        >
          {t("events.end")}
        </Button>
      )}
      <Button
        color={event.interested ? "primary" : "neutral"}
        variant={event.interested ? "solid" : "soft"}
        size="sm"
        aria-pressed={event.interested}
        startDecorator={
          event.interested ? (
            <CheckIcon weight="bold" />
          ) : (
            <StarIcon weight="fill" />
          )
        }
        disabled={toggling}
        onClick={() =>
          toggleInterest(
            { eventId: event.id, interested: !event.interested },
            { onError }
          )
        }
      >
        {t("events.interested")}
      </Button>
      <Tooltip content={t("events.more")} placement="top">
        <IconButton
          size="sm"
          aria-label={t("events.more")}
          onClick={(clickEvent) =>
            openContextMenu(clickEvent, {
              type: "space-event",
              space,
              event
            })
          }
        >
          <DotsThreeIcon weight="bold" />
        </IconButton>
      </Tooltip>
    </>
  );
});
