import { Button } from "@components/Button";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { Paper } from "@components/Paper";
import { RadioCard } from "@components/RadioCard";
import { ModalField } from "@components/SpaceSettings/pages/people/onboarding/OnboardingAnswerModal";
import {
  EMPTY_IMAGE_DRAFT,
  SpaceImageField,
  type SpaceImageDraft,
  useImageDraftPreview
} from "@components/SpaceSettings/pages/general/profile/SpaceImageField";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { toDatetimeLocalValue } from "@mutualzz/client";
import {
  type APISpaceEvent,
  ChannelType,
  type HttpException,
  SPACE_EVENT_DESCRIPTION_MAX_LENGTH,
  SPACE_EVENT_LOCATION_MAX_LENGTH,
  SPACE_EVENT_NAME_MAX_LENGTH,
  SpaceEventEntityType,
  SpaceEventStatus
} from "@mutualzz/types";
import {
  Input,
  Option,
  Select,
  Stack,
  Textarea,
  Typography
} from "@mutualzz/ui-web";
import { MapPinIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { SpaceEventCard } from "./SpaceEventCard";
import {
  buildRecurrence,
  canPlaceExternalEvent,
  eventVoiceChannels,
  REPEAT_KINDS,
  type RepeatKind,
  repeatKindOf,
  repeatLabel
} from "./spaceEvents.utils";
import { type SpaceEventDraftBody, useSaveSpaceEvent } from "./useSpaceEvents";

interface Props {
  space: Space;
  event?: APISpaceEvent;
}

const NO_CHANNEL = "__none__";
const HOUR_MS = 60 * 60 * 1000;

const nextFullHour = () =>
  new Date(Math.ceil((Date.now() + 1) / HOUR_MS) * HOUR_MS);

const parseLocal = (value: string) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : new Date(time);
};

export const SpaceEventEditorModal = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t, i18n } = useTranslation(["space", "common"]);
  const me = space.members.me;
  const isEditing = !!event;
  const isLive = event?.status === SpaceEventStatus.Active;
  const voiceChannels = me ? eventVoiceChannels(space, me) : [];
  const canExternal = !!me && canPlaceExternalEvent(me);

  const [step, setStep] = useState(isEditing ? 1 : 0);
  const [entityType, setEntityType] = useState<SpaceEventEntityType>(
    event?.entityType ??
      (voiceChannels.length > 0
        ? SpaceEventEntityType.Voice
        : SpaceEventEntityType.External)
  );
  const [channelId, setChannelId] = useState<string | null>(
    event?.channelId ?? voiceChannels[0]?.id ?? null
  );
  const [location, setLocation] = useState(event?.location ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const initialStart = toDatetimeLocalValue(
    event ? new Date(event.startsAt) : nextFullHour()
  );
  const [startsAt, setStartsAt] = useState(initialStart);
  const [endsAt, setEndsAt] = useState(
    event?.endsAt ? toDatetimeLocalValue(new Date(event.endsAt)) : ""
  );
  const initialRepeat = repeatKindOf(event?.recurrence ?? null);
  const [repeat, setRepeat] = useState<RepeatKind>(initialRepeat);
  const [cover, setCover] = useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const currentCoverUrl = event?.image
    ? space.eventCoverUrl(event.image)
    : null;
  const coverPreview = useImageDraftPreview(currentCoverUrl, cover);
  const { mutate: save, isPending } = useSaveSpaceEvent(space.id);

  const isVoice = entityType === SpaceEventEntityType.Voice;
  const startDate = parseLocal(startsAt);
  const endDate = endsAt ? parseLocal(endsAt) : null;
  const startChanged = startsAt !== initialStart;
  const repeatChanged = repeat !== initialRepeat;

  const locationIssue = isVoice
    ? !channelId || !voiceChannels.some((channel) => channel.id === channelId)
    : !location.trim();

  const detailsIssue = (() => {
    if (!name.trim()) return t("events.editor.nameRequired");
    if (!startDate) return t("events.editor.startRequired");
    if (!isLive && (startChanged || !isEditing) && startDate <= new Date())
      return t("events.editor.startInPast");
    if (!isVoice && !endDate) return t("events.editor.endRequired");
    if (endsAt && !endDate) return t("events.editor.endRequired");
    if (endDate && startDate && endDate <= startDate)
      return t("events.editor.endBeforeStart");
    return null;
  })();

  const previewEvent: APISpaceEvent = {
    id: event?.id ?? "preview",
    spaceId: space.id,
    creatorId: event?.creatorId ?? me?.userId ?? null,
    name: name.trim() || t("events.editor.namePlaceholder"),
    description: description.trim() || null,
    startsAt: (startDate ?? new Date()).toISOString(),
    endsAt: endDate?.toISOString() ?? null,
    entityType,
    channelId: isVoice ? channelId : null,
    location: isVoice ? null : location.trim(),
    image: null,
    status: event?.status ?? SpaceEventStatus.Scheduled,
    recurrence: startDate ? buildRecurrence(repeat, startDate) : null,
    interestedCount: event?.interestedCount ?? 0,
    createdAt: event?.createdAt ?? new Date().toISOString()
  };

  const submit = () => {
    if (!startDate) return;
    const lockedOnLive = isLive;
    const sendsSchedule = !isEditing || startChanged || repeatChanged;
    const body: Partial<SpaceEventDraftBody> = {
      name: name.trim(),
      description: description.trim() || null,
      endsAt: endDate?.toISOString() ?? null,
      location: isVoice ? null : location.trim()
    };
    if (!lockedOnLive) {
      body.entityType = entityType;
      body.channelId = isVoice ? channelId : null;
      if (sendsSchedule) {
        body.startsAt = startDate.toISOString();
        body.recurrence = buildRecurrence(repeat, startDate);
      }
    }
    if (cover.remove) body.image = null;

    save(
      {
        eventId: event?.id ?? null,
        body: body as SpaceEventDraftBody,
        cover: cover.file
      },
      {
        onSuccess: () => {
          toast.success(
            isEditing ? t("events.editor.saved") : t("events.editor.created")
          );
          closeModal();
        },
        onError: (error) =>
          toast.error(
            (error as HttpException).message || t("events.editor.saveFailed")
          )
      }
    );
  };

  const stepTitle =
    step === 0
      ? t("events.editor.whereTitle")
      : step === 1
        ? t("events.editor.infoTitle")
        : t("events.editor.reviewTitle");
  const stepBody =
    step === 0
      ? t("events.editor.whereBody")
      : step === 1
        ? t("events.editor.infoBody")
        : t("events.editor.reviewBody");

  const canGoNext = step === 0 ? !locationIssue : !detailsIssue;

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={4}
      width={520}
      maxWidth="90vw"
      maxHeight="85vh"
    >
      <Stack direction="column" spacing={1}>
        <Typography level="label-sm" textColor="muted" fontWeight={700}>
          {isEditing ? t("events.edit") : t("events.create")} ·{" "}
          {t("events.editor.stepCount", { step: step + 1, total: 3 })}
        </Typography>
        <Typography level="h5" fontWeight="bold">
          {stepTitle}
        </Typography>
        <Typography level="body-sm" textColor="secondary">
          {stepBody}
        </Typography>
      </Stack>

      <Stack
        direction="column"
        spacing={3}
        flex={1}
        minHeight={0}
        overflow="auto"
      >
        {step === 0 && (
          <>
            <Stack direction="column" spacing={1.5} role="radiogroup">
              <RadioCard
                selected={isVoice}
                disabled={isLive || voiceChannels.length === 0}
                onSelect={() => setEntityType(SpaceEventEntityType.Voice)}
                icon={<ChannelIcon type={ChannelType.Voice} />}
                title={t("events.editor.voiceChannel")}
                description={t("events.editor.voiceDescription")}
              />
              <RadioCard
                selected={!isVoice}
                disabled={isLive || !canExternal}
                onSelect={() => setEntityType(SpaceEventEntityType.External)}
                icon={<MapPinIcon weight="fill" />}
                title={t("events.editor.somewhereElse")}
                description={t("events.editor.somewhereElseDescription")}
              />
            </Stack>
            {isVoice ? (
              <ModalField label={t("events.editor.channel")}>
                <Select
                  color="neutral"
                  aria-label={t("events.editor.channel")}
                  value={channelId ?? NO_CHANNEL}
                  disabled={isLive}
                  onValueChange={(selected) =>
                    setChannelId(
                      selected === NO_CHANNEL ? null : String(selected)
                    )
                  }
                >
                  <Option value={NO_CHANNEL}>
                    {t("events.editor.pickChannel")}
                  </Option>
                  {voiceChannels.map((channel) => (
                    <Option key={channel.id} value={channel.id}>
                      <ChannelName
                        name={channel.name}
                        spaceId={channel.spaceId}
                      />
                    </Option>
                  ))}
                </Select>
              </ModalField>
            ) : (
              <ModalField label={t("events.editor.location")}>
                <Input
                  type="text"
                  fullWidth
                  value={location}
                  maxLength={SPACE_EVENT_LOCATION_MAX_LENGTH}
                  placeholder={t("events.editor.locationPlaceholder")}
                  aria-label={t("events.editor.location")}
                  onChange={(changeEvent) =>
                    setLocation(changeEvent.target.value)
                  }
                />
              </ModalField>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <ModalField label={t("events.editor.name")}>
              <Input
                type="text"
                fullWidth
                value={name}
                maxLength={SPACE_EVENT_NAME_MAX_LENGTH}
                placeholder={t("events.editor.namePlaceholder")}
                aria-label={t("events.editor.name")}
                onChange={(changeEvent) => setName(changeEvent.target.value)}
              />
            </ModalField>
            <Stack direction="row" spacing={2}>
              <Stack direction="column" flex={1} minWidth={0}>
                <ModalField label={t("events.editor.start")}>
                  <Input
                    type="datetime-local"
                    fullWidth
                    value={startsAt}
                    min={isLive ? undefined : toDatetimeLocalValue(new Date())}
                    disabled={isLive}
                    aria-label={t("events.editor.start")}
                    onChange={setStartsAt}
                  />
                </ModalField>
              </Stack>
              <Stack direction="column" flex={1} minWidth={0}>
                <ModalField label={t("events.editor.end")}>
                  <Input
                    type="datetime-local"
                    fullWidth
                    value={endsAt}
                    min={startsAt || toDatetimeLocalValue(new Date())}
                    aria-label={t("events.editor.end")}
                    onChange={setEndsAt}
                  />
                  {isVoice && (
                    <Typography level="body-xs" textColor="muted">
                      {t("events.editor.endOptional")}
                    </Typography>
                  )}
                </ModalField>
              </Stack>
            </Stack>
            <ModalField label={t("events.editor.repeat")}>
              <Select
                color="neutral"
                aria-label={t("events.editor.repeat")}
                value={repeat}
                disabled={isLive || !startDate}
                onValueChange={(selected) =>
                  setRepeat(String(selected) as RepeatKind)
                }
              >
                {REPEAT_KINDS.map((kind) => (
                  <Option key={kind} value={kind}>
                    {repeatLabel(
                      startDate ? buildRecurrence(kind, startDate) : null,
                      i18n.language,
                      t
                    )}
                  </Option>
                ))}
              </Select>
            </ModalField>
            <ModalField label={t("events.editor.description")}>
              <Textarea
                value={description}
                maxLength={SPACE_EVENT_DESCRIPTION_MAX_LENGTH}
                rows={4}
                placeholder={t("events.editor.descriptionPlaceholder")}
                aria-label={t("events.editor.description")}
                onChange={(changeEvent) =>
                  setDescription(changeEvent.target.value)
                }
              />
            </ModalField>
            <ModalField
              label={t("events.editor.cover")}
              description={t("events.editor.coverHint")}
            >
              <SpaceImageField
                currentUrl={currentCoverUrl}
                draft={cover}
                onChange={setCover}
                width="100%"
                height={160}
              />
            </ModalField>
            {detailsIssue && (
              <Typography level="body-xs" textColor="muted">
                {detailsIssue}
              </Typography>
            )}
          </>
        )}

        {step === 2 && (
          <SpaceEventCard
            space={space}
            event={previewEvent}
            coverUrl={coverPreview}
            fullDescription
            showInterested={isEditing}
          />
        )}
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1.25}>
        {step > 0 ? (
          <Button
            color="neutral"
            variant="plain"
            disabled={isPending}
            onClick={() => setStep(step - 1)}
          >
            {t("common:back")}
          </Button>
        ) : null}
        <Stack flex={1} />
        <Button
          color="neutral"
          disabled={isPending}
          onClick={() => closeModal()}
        >
          {t("common:cancel")}
        </Button>
        {step < 2 ? (
          <Button
            color="primary"
            disabled={!canGoNext}
            onClick={() => setStep(step + 1)}
          >
            {t("events.editor.next")}
          </Button>
        ) : (
          <Button
            color="primary"
            loading={isPending}
            disabled={!!detailsIssue || locationIssue}
            onClick={submit}
          >
            {isEditing ? t("events.editor.save") : t("events.create")}
          </Button>
        )}
      </Stack>
    </Paper>
  );
});
