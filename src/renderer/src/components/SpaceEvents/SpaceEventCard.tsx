import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEvent,
  ChannelType,
  SpaceEventEntityType
} from "@mutualzz/types";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  MapPinIcon,
  UsersIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  eventChannel,
  formatEventTime,
  isSpaceEventLive,
  repeatLabel
} from "./spaceEvents.utils";

interface Props {
  space: Space;
  event: APISpaceEvent;
  coverUrl?: string | null;
  fullDescription?: boolean;
  showInterested?: boolean;
  actions?: ReactNode;
  onOpen?: () => void;
}

const InfoRow = ({
  icon,
  children
}: {
  icon: ReactNode;
  children: ReactNode;
}) => (
  <Stack direction="row" alignItems="center" spacing={1.5} minWidth={0}>
    <IconSlot size={16}>{icon}</IconSlot>
    <Typography
      level="body-sm"
      textColor="secondary"
      whiteSpace="nowrap"
      overflow="hidden"
      textOverflow="ellipsis"
    >
      {children}
    </Typography>
  </Stack>
);

export const SpaceEventCard = observer(
  ({
    space,
    event,
    coverUrl,
    fullDescription = false,
    showInterested = true,
    actions,
    onOpen
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t, i18n } = useTranslation("space");
    const live = isSpaceEventLive(event);
    const channel = eventChannel(space, event);
    const cover =
      coverUrl !== undefined
        ? coverUrl
        : event.image
          ? space.eventCoverUrl(event.image)
          : null;

    return (
      <Paper
        direction="column"
        borderRadius={12}
        overflow="hidden"
        elevation={app.settings?.preferEmbossed ? 3 : 0}
        surfaceRole="card"
      >
        {cover && (
          <img
            src={cover}
            alt=""
            css={{
              display: "block",
              width: "100%",
              height: 160,
              objectFit: "cover"
            }}
          />
        )}
        <Stack
          direction="column"
          spacing={2}
          p={3}
          role={onOpen ? "button" : undefined}
          tabIndex={onOpen ? 0 : undefined}
          onClick={onOpen}
          onKeyDown={(keyEvent) => {
            if (!onOpen) return;
            if (keyEvent.key !== "Enter" && keyEvent.key !== " ") return;
            keyEvent.preventDefault();
            onOpen();
          }}
          css={{ cursor: onOpen ? "pointer" : undefined }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <IconSlot size={16}>
              <CalendarBlankIcon
                weight="fill"
                color={live ? theme.colors.success : undefined}
              />
            </IconSlot>
            <Typography
              level="label-sm"
              fontWeight={700}
              textColor={live ? theme.colors.success : "secondary"}
            >
              {live
                ? t("events.liveNow")
                : formatEventTime(event.startsAt, i18n.language)}
              {!live &&
                event.endsAt &&
                ` – ${formatEventTime(event.endsAt, i18n.language)}`}
            </Typography>
          </Stack>

          <Stack direction="column" spacing={1}>
            <Typography
              level="h6"
              fontWeight="bold"
              css={{ wordBreak: "break-word" }}
            >
              {event.name}
            </Typography>
            {event.description && (
              <Typography
                level="body-sm"
                textColor="secondary"
                css={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  ...(!fullDescription && {
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden"
                  })
                }}
              >
                {event.description}
              </Typography>
            )}
          </Stack>

          <Stack direction="column" spacing={1}>
            {event.entityType === SpaceEventEntityType.Voice ? (
              <InfoRow icon={<ChannelIcon type={ChannelType.Voice} />}>
                {channel?.name ? (
                  <ChannelName name={channel.name} spaceId={space.id} />
                ) : (
                  t("events.unknownChannel")
                )}
              </InfoRow>
            ) : (
              <InfoRow icon={<MapPinIcon weight="fill" />}>
                {event.location}
              </InfoRow>
            )}
            {event.recurrence && (
              <InfoRow icon={<ArrowsClockwiseIcon weight="bold" />}>
                {repeatLabel(event.recurrence, i18n.language, t)}
              </InfoRow>
            )}
            {showInterested && (
              <InfoRow icon={<UsersIcon weight="fill" />}>
                {t("events.interestedCount", { count: event.interestedCount })}
              </InfoRow>
            )}
          </Stack>
        </Stack>
        {actions && (
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="flex-end"
            spacing={1.25}
            px={3}
            pb={3}
          >
            {actions}
          </Stack>
        )}
      </Paper>
    );
  }
);
