import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceEventForUser } from "@mutualzz/types";
import { CircularProgress, Stack, Typography } from "@mutualzz/ui-web";
import { ArrowLeftIcon, CalendarPlusIcon, XIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceEventActions } from "./SpaceEventActions";
import { SpaceEventCard } from "./SpaceEventCard";
import { SpaceEventEditorModal } from "./SpaceEventEditorModal";
import { canCreateSpaceEvents, visibleSpaceEvents } from "./spaceEvents.utils";
import { useSpaceEventInterested, useSpaceEvents } from "./useSpaceEvents";

interface Props {
  space: Space;
  initialEventId?: string;
}

const InterestedList = observer(
  ({ space, event }: { space: Space; event: APISpaceEventForUser }) => {
    const { t } = useTranslation("space");
    const { data, isLoading } = useSpaceEventInterested(space.id, event.id);

    return (
      <Stack direction="column" spacing={1.5}>
        <Typography
          level="body-xs"
          fontWeight={700}
          textColor="secondary"
          textTransform="uppercase"
        >
          {t("events.interestedTitle", { count: event.interestedCount })}
        </Typography>
        {isLoading ? (
          <Stack justifyContent="center" py={2}>
            <CircularProgress size="sm" />
          </Stack>
        ) : (data ?? []).length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("events.interestedEmpty")}
          </Typography>
        ) : (
          (data ?? []).map((entry) => {
            const member = space.members.get(entry.userId);
            const name =
              member?.displayName ??
              entry.user?.globalName ??
              entry.user?.username ??
              t("events.unknownUser");
            return (
              <Stack
                key={entry.userId}
                direction="row"
                alignItems="center"
                spacing={2}
              >
                <UserAvatar user={entry.user} size="sm" />
                <Typography level="body-sm" fontWeight={600}>
                  {name}
                </Typography>
              </Stack>
            );
          })
        )}
      </Stack>
    );
  }
);

export const SpaceEventsModal = observer(({ space, initialEventId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { openModal, closeModal } = useModal();
  const { data, isLoading } = useSpaceEvents(space.id);
  const events = visibleSpaceEvents(space, data);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEventId ?? null
  );
  const selected = selectedId
    ? (events.find((event) => event.id === selectedId) ?? null)
    : null;
  const canCreate = canCreateSpaceEvents(space, space.members.me);
  const creator = selected?.creatorId
    ? space.members.get(selected.creatorId)
    : null;

  const openEditor = () =>
    openModal("space-event-editor", <SpaceEventEditorModal space={space} />);

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={4}
      width={560}
      maxWidth="90vw"
      height="min(720px, 85vh)"
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        {selected && (
          <Tooltip content={t("events.back")} placement="top">
            <IconButton
              aria-label={t("events.back")}
              onClick={() => setSelectedId(null)}
            >
              <ArrowLeftIcon weight="bold" />
            </IconButton>
          </Tooltip>
        )}
        <Typography level="h5" fontWeight="bold" flex={1} minWidth={0}>
          {selected
            ? t("events.details")
            : t("events.count", { count: events.length })}
        </Typography>
        {!selected && canCreate && (
          <Button
            color="primary"
            size="sm"
            startDecorator={<CalendarPlusIcon weight="fill" />}
            onClick={openEditor}
          >
            {t("events.create")}
          </Button>
        )}
        <Tooltip content={t("common:close")} placement="top">
          <IconButton
            aria-label={t("common:close")}
            onClick={() => closeModal()}
          >
            <XIcon weight="bold" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack
        direction="column"
        spacing={2.5}
        flex={1}
        minHeight={0}
        overflow="auto"
      >
        {isLoading ? (
          <Stack justifyContent="center" py={6}>
            <CircularProgress size="sm" />
          </Stack>
        ) : selected ? (
          <>
            <SpaceEventCard
              space={space}
              event={selected}
              fullDescription
              actions={<SpaceEventActions space={space} event={selected} />}
            />
            {creator && (
              <Typography level="body-sm" textColor="muted">
                {t("events.createdBy", { name: creator.displayName })}
              </Typography>
            )}
            <InterestedList space={space} event={selected} />
          </>
        ) : events.length === 0 ? (
          <Stack
            direction="column"
            alignItems="center"
            justifyContent="center"
            spacing={1.5}
            flex={1}
            py={6}
            textAlign="center"
          >
            <Typography level="h6" fontWeight="bold">
              {t("events.empty")}
            </Typography>
            <Typography level="body-sm" textColor="secondary">
              {canCreate ? t("events.emptyBody") : t("events.emptyBodyMember")}
            </Typography>
          </Stack>
        ) : (
          events.map((event) => (
            <SpaceEventCard
              key={event.id}
              space={space}
              event={event}
              onOpen={() => setSelectedId(event.id)}
              actions={<SpaceEventActions space={space} event={event} />}
            />
          ))
        )}
      </Stack>
    </Paper>
  );
});
