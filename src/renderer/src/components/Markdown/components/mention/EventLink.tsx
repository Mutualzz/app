import { SpaceEventsModal } from "@components/SpaceEvents/SpaceEventsModal";
import { useSpaceEvents } from "@components/SpaceEvents/useSpaceEvents";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  spaceId: Snowflake;
  eventId: Snowflake;
}

export const EventLink = observer(
  ({ spaceId, eventId, attributes, children }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const { openModal } = useModal();
    const space = app.spaces.get(spaceId);
    const { data: events } = useSpaceEvents(spaceId, !!space);
    const event = events?.find((candidate) => candidate.id === eventId);

    return (
      <LinkPill
        attributes={attributes}
        onOpen={
          space && event
            ? () =>
                openModal(
                  "space-events",
                  <SpaceEventsModal space={space} initialEventId={eventId} />
                )
            : undefined
        }
        content={
          <>
            <CalendarBlankIcon weight="bold" size={14} />
            <Typography
              lineHeight={1}
              textColor={event ? undefined : "secondary"}
            >
              {event?.name ?? t("events.unknownEvent")}
            </Typography>
          </>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
