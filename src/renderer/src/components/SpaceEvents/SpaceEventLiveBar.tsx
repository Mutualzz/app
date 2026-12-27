import { Button } from "@components/Button";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CalendarStarIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { SpaceEventsModal } from "./SpaceEventsModal";
import { isSpaceEventLive } from "./spaceEvents.utils";
import { useSpaceEvents } from "./useSpaceEvents";

interface Props {
  channel: Channel;
}

export const SpaceEventLiveBar = observer(({ channel }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { openModal } = useModal();
  const { theme } = useTheme();
  const space = channel.spaceId ? app.spaces.get(channel.spaceId) : undefined;
  const { data: events } = useSpaceEvents(space?.id ?? "", !!space);
  const liveEvent = events?.find(
    (event) => event.channelId === channel.id && isSpaceEventLive(event)
  );

  if (!space || !liveEvent) return null;

  return (
    <Paper
      px={2}
      py={1}
      mx={2}
      mt={2}
      borderRadius={8}
      variant="soft"
      color="success"
      direction="row"
      alignItems="center"
      spacing={1.5}
    >
      <CalendarStarIcon weight="fill" size={18} />
      <Stack flex={1} minWidth={0}>
        <Typography
          level="body-xs"
          weight="bold"
          textColor={theme.colors.success}
        >
          {t("events.liveBar")}
        </Typography>
        <Typography
          level="label-sm"
          weight="bold"
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {liveEvent.name}
        </Typography>
      </Stack>
      <Button
        size="sm"
        variant="soft"
        color="success"
        onClick={() =>
          openModal(
            "space-events",
            <SpaceEventsModal space={space} initialEventId={liveEvent.id} />
          )
        }
      >
        {t("events.details")}
      </Button>
    </Paper>
  );
});
