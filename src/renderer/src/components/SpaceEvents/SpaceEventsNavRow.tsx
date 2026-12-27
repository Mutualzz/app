import { SidebarNavRow } from "@components/Channel/SidebarNavRow";
import { useModal } from "@contexts/Modal.context";
import { Typography, useTheme } from "@mutualzz/ui-web";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { SpaceEventsModal } from "./SpaceEventsModal";
import { isSpaceEventLive, visibleSpaceEvents } from "./spaceEvents.utils";
import { useSpaceEvents } from "./useSpaceEvents";

interface Props {
  space: Space;
}

export const SpaceEventsNavRow = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { openModal, isModalOpen } = useModal();
  const { data } = useSpaceEvents(space.id);
  const events = visibleSpaceEvents(space, data);
  const liveCount = events.filter(isSpaceEventLive).length;

  return (
    <SidebarNavRow
      icon={<CalendarBlankIcon weight="bold" />}
      label={
        events.length > 0
          ? t("events.count", { count: events.length })
          : t("events.title")
      }
      active={isModalOpen("space-events")}
      onClick={() =>
        openModal("space-events", <SpaceEventsModal space={space} />)
      }
      trailing={
        liveCount > 0 ? (
          <Typography
            level="body-xs"
            fontWeight={700}
            textColor={theme.colors.success}
            textTransform="uppercase"
          >
            {t("events.live")}
          </Typography>
        ) : undefined
      }
    />
  );
});
