import { Button } from "@components/Button";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { onboardingPreview } from "@components/SpaceOnboarding/onboardingPreview";
import {
  everyoneCanView,
  onboardingCategoryChildren,
  onboardingQueryKey,
  onboardingRequirementCounts
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import {
  SettingsActionRow,
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import {
  type APISpaceOnboarding,
  type HttpException,
  ONBOARDING_MAX_DEFAULT_CHANNELS,
  ONBOARDING_MAX_PROMPTS,
  ONBOARDING_MIN_DEFAULT_CHANNELS,
  ONBOARDING_MIN_SENDABLE_CHANNELS,
  SpaceOnboardingMode
} from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Divider,
  LinearProgress,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  WarningCircleIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  groupOnboardingChannels,
  OnboardingChannelSummary,
  OnboardingDefaultChannels
} from "./OnboardingChecklists";
import { DashedAddButton } from "./DashedAddButton";
import { OnboardingQuestionCard } from "./OnboardingQuestionCard";
import { SpaceGuideSettings } from "./guide/SpaceGuideSettings";
import {
  emptyPrompt,
  isPromptComplete,
  type OnboardingDraft,
  type OnboardingPromptDraft,
  toOnboardingBody,
  toOnboardingDraft,
  toPreviewOnboarding
} from "./onboardingDraft";

type OnboardingPage = "overview" | "preJoin" | "postJoin" | "guide";

const SUMMARY_WIDTH = 240;

interface Props {
  space: Space;
}

const RequirementLine = ({ met, label }: { met: boolean; label: string }) => (
  <Stack direction="row" alignItems="center" spacing={1}>
    <Typography
      color={met ? "success" : "warning"}
      variant="plain"
      display="flex"
    >
      {met ? (
        <CheckCircleIcon weight="fill" />
      ) : (
        <WarningCircleIcon weight="fill" />
      )}
    </Typography>
    <Typography level="body-sm">{label}</Typography>
  </Stack>
);

const PageHeader = ({
  title,
  description,
  links
}: {
  title?: string;
  description: string;
  links?: ReactNode;
}) => (
  <Stack direction="column" spacing={0.5}>
    {title && (
      <Typography level="h6" fontWeight="bold">
        {title}
      </Typography>
    )}
    <Typography level="body-sm" textColor="muted">
      {description}
    </Typography>
    {links}
  </Stack>
);

const sameDraft = (first: OnboardingDraft, second: OnboardingDraft) =>
  JSON.stringify(toOnboardingBody(first)) ===
  JSON.stringify(toOnboardingBody(second));

export const SpaceOnboardingSettings = observer(({ space }: Props) => {
  const { t } = useTranslation(["space", "common"]);
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { closeAllModals } = useModal();
  const navigate = useNavigate();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );
  const { data, isLoading } = useSpaceOnboarding(space.id);
  const { data: guide } = useSpaceGuide(space.id);
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [page, setPage] = useState<OnboardingPage>("overview");

  useEffect(() => {
    if (data && !draft)
      setDraft(
        onboardingPreview.returnDraftFor(space.id) ?? toOnboardingDraft(data)
      );
  }, [data, draft, space.id]);

  useEffect(() => {
    if (draft) onboardingPreview.clearReturnDraft(space.id);
  }, [draft, space.id]);

  const baseline = data ? toOnboardingDraft(data) : null;

  const { mutate: saveOnboarding, isPending: saving } = useMutation({
    mutationFn: (current: OnboardingDraft) =>
      app.rest.put<APISpaceOnboarding, ReturnType<typeof toOnboardingBody>>(
        `/spaces/${space.id}/onboarding`,
        toOnboardingBody(current)
      ),
    onSuccess: (saved) => {
      queryClient.setQueryData(onboardingQueryKey(space.id), saved);
      setDraft(toOnboardingDraft(saved));
      toast.success(t("profile.updatedSuccess"));
    },
    onError: (error: HttpException) =>
      toast.error(
        error.errors?.[0]?.message ?? error.message ?? t("profile.genericError")
      )
  });

  useSettingsDraft({
    dirty: !!draft && !!baseline && !sameDraft(draft, baseline),
    saving,
    onSave: () => {
      if (!draft) return;
      const unfinished = draft.prompts.find(
        (prompt) => !isPromptComplete(prompt)
      );
      if (unfinished) {
        toast.error(t("onboarding.settings.incompleteQuestions"));
        setPage(unfinished.inOnboarding ? "preJoin" : "postJoin");
        return;
      }
      saveOnboarding(draft);
    },
    onReset: () => {
      if (baseline) setDraft(baseline);
    }
  });

  if (isLoading || !draft)
    return (
      <Stack alignItems="center" justifyContent="center" p={6}>
        <CircularProgress />
      </Stack>
    );

  const updateDraft = (changes: Partial<OnboardingDraft>) =>
    setDraft((current) => (current ? { ...current, ...changes } : current));

  const counts = onboardingRequirementCounts(space, draft);
  const visibleMet = counts.visible >= ONBOARDING_MIN_DEFAULT_CHANNELS;
  const sendableMet = counts.sendable >= ONBOARDING_MIN_SENDABLE_CHANNELS;
  const channelsReady = visibleMet && sendableMet;
  const preJoinPrompts = draft.prompts.filter((prompt) => prompt.inOnboarding);
  const postJoinPrompts = draft.prompts.filter(
    (prompt) => !prompt.inOnboarding
  );
  const questionsReady = draft.prompts.every(isPromptComplete);
  const canEnable = channelsReady && questionsReady;

  const publicChannels = groupOnboardingChannels(space)
    .flatMap((group) => group.channels)
    .filter((channel) => everyoneCanView(space, channel));
  const categoryChildren = onboardingCategoryChildren(space);
  const coveredIds = new Set([
    ...draft.defaultChannelIds,
    ...draft.prompts.flatMap((prompt) =>
      prompt.options.flatMap((option) =>
        option.channelIds.flatMap(
          (channelId) => categoryChildren(channelId) ?? [channelId]
        )
      )
    )
  ]);
  const missingCount = publicChannels.filter(
    (channel) => !coveredIds.has(channel.id)
  ).length;
  const coveredCount = publicChannels.length - missingCount;

  const startPreview = () => {
    onboardingPreview.start(
      space.id,
      toPreviewOnboarding(space.id, draft),
      draft
    );
    closeAllModals();
    navigate({ to: "/spaces/$spaceId", params: { spaceId: space.id } });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const oldIndex = draft.prompts.findIndex(
      (prompt) => prompt.key === active.id
    );
    const newIndex = draft.prompts.findIndex(
      (prompt) => prompt.key === over.id
    );
    if (oldIndex < 0 || newIndex < 0) return;
    updateDraft({ prompts: arrayMove(draft.prompts, oldIndex, newIndex) });
  };

  const updatePrompt = (prompt: OnboardingPromptDraft) =>
    updateDraft({
      prompts: draft.prompts.map((item) =>
        item.key === prompt.key ? prompt : item
      )
    });

  const previewLink = (
    <Stack direction="row" pt={0.5}>
      <Button size="sm" variant="plain" color="primary" onClick={startPreview}>
        {t("onboarding.settings.preview")}
      </Button>
    </Stack>
  );

  const backButton = (
    <Stack direction="row">
      <Button
        size="sm"
        variant="outlined"
        color="neutral"
        startDecorator={<ArrowLeftIcon weight="bold" />}
        onClick={() => setPage("overview")}
      >
        {t("common:back")}
      </Button>
    </Stack>
  );

  const questionList = (
    prompts: OnboardingPromptDraft[],
    numberOffset: number,
    inOnboarding: boolean
  ) => (
    <Stack direction="column" spacing={2}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={prompts.map((prompt) => prompt.key)}
          strategy={verticalListSortingStrategy}
        >
          <Stack direction="column" spacing={2}>
            {prompts.map((prompt, index) => (
              <OnboardingQuestionCard
                key={prompt.key}
                space={space}
                prompt={prompt}
                number={numberOffset + index + 1}
                onChange={updatePrompt}
                onDelete={() =>
                  updateDraft({
                    prompts: draft.prompts.filter(
                      (item) => item.key !== prompt.key
                    )
                  })
                }
              />
            ))}
          </Stack>
        </SortableContext>
      </DndContext>
      {draft.prompts.length < ONBOARDING_MAX_PROMPTS && (
        <DashedAddButton
          label={t("onboarding.settings.addQuestion")}
          disabled={saving}
          onClick={() =>
            updateDraft({
              prompts: [...draft.prompts, emptyPrompt(inOnboarding)]
            })
          }
        />
      )}
    </Stack>
  );

  if (page === "guide")
    return (
      <SpaceGuideSettings
        space={space}
        onboardingEnabled={!!data?.enabled}
        onBack={() => setPage("overview")}
      />
    );

  if (page === "preJoin")
    return (
      <Stack direction="column" spacing={4}>
        {backButton}
        <Stack direction="row" alignItems="flex-start" spacing={4}>
          <Stack direction="column" spacing={4} flex={1} minWidth={0}>
            <PageHeader
              title={t("onboarding.settings.defaultChannels")}
              description={t("onboarding.settings.defaultChannelsDescription")}
              links={previewLink}
            />
            <SettingsSection>
              <Stack direction="column" spacing={1}>
                <RequirementLine
                  met={visibleMet}
                  label={t("onboarding.settings.requirementVisible", {
                    current: counts.visible,
                    required: ONBOARDING_MIN_DEFAULT_CHANNELS
                  })}
                />
                <RequirementLine
                  met={sendableMet}
                  label={t("onboarding.settings.requirementSendable", {
                    current: counts.sendable,
                    required: ONBOARDING_MIN_SENDABLE_CHANNELS
                  })}
                />
              </Stack>
              <SettingsToggleRow
                title={t("onboarding.settings.advancedMode")}
                description={t("onboarding.settings.advancedModeDescription")}
                checked={draft.mode === SpaceOnboardingMode.Advanced}
                disabled={saving}
                onChange={(checked) =>
                  updateDraft({
                    mode: checked
                      ? SpaceOnboardingMode.Advanced
                      : SpaceOnboardingMode.Default
                  })
                }
              />
            </SettingsSection>
            <OnboardingDefaultChannels
              space={space}
              selected={draft.defaultChannelIds}
              onChange={(defaultChannelIds) =>
                updateDraft({
                  defaultChannelIds: defaultChannelIds.slice(
                    0,
                    ONBOARDING_MAX_DEFAULT_CHANNELS
                  )
                })
              }
            />
            <Divider lineColor="muted" css={{ opacity: 0.25 }} />
            <PageHeader
              title={t("onboarding.settings.preJoinQuestions")}
              description={t("onboarding.settings.preJoinQuestionsDescription")}
            />
            {questionList(preJoinPrompts, 0, true)}
          </Stack>
          <Box width={SUMMARY_WIDTH} flexShrink={0} position="sticky" top={0}>
            <OnboardingChannelSummary
              space={space}
              selected={draft.defaultChannelIds}
              sendable={counts.sendable}
            />
          </Box>
        </Stack>
      </Stack>
    );

  if (page === "postJoin")
    return (
      <Stack direction="column" spacing={4} maxWidth={720}>
        {backButton}
        <PageHeader
          title={t("onboarding.settings.postJoinQuestions")}
          description={t("onboarding.settings.postJoinQuestionsDescription")}
          links={previewLink}
        />
        {publicChannels.length > 0 && (
          <SettingsSection>
            <Stack direction="row" alignItems="center" spacing={3}>
              <Typography level="body-xs" textColor="muted" flex={1}>
                {missingCount === 0
                  ? t("onboarding.settings.coverageDone")
                  : t("onboarding.settings.coverageMissing", {
                      number: missingCount
                    })}
              </Typography>
              <LinearProgress
                aria-label={t("onboarding.settings.postJoinQuestions")}
                length={120}
                determinate
                value={(coveredCount / publicChannels.length) * 100}
                color={missingCount === 0 ? "success" : "warning"}
              />
            </Stack>
          </SettingsSection>
        )}
        {questionList(postJoinPrompts, preJoinPrompts.length, false)}
      </Stack>
    );

  return (
    <Stack direction="column" spacing={4} maxWidth={720}>
      <PageHeader
        description={t("onboarding.settings.intro")}
        links={previewLink}
      />
      <SettingsSection>
        <SettingsToggleRow
          title={t("onboarding.settings.enable")}
          description={
            !draft.enabled && !canEnable
              ? t("onboarding.settings.requirementsNotMet")
              : t("onboarding.settings.enableDescription")
          }
          checked={draft.enabled}
          disabled={saving || (!draft.enabled && !canEnable)}
          onChange={(checked) => updateDraft({ enabled: checked })}
        />
        <SettingsActionRow
          title={t("onboarding.settings.preJoinTitle")}
          description={
            channelsReady
              ? t("onboarding.settings.preJoinStatus", {
                  channels: draft.defaultChannelIds.length,
                  questions: preJoinPrompts.length
                })
              : t("onboarding.settings.requirementsNotMet")
          }
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onClick={() => setPage("preJoin")}
        />
        <SettingsActionRow
          title={t("onboarding.settings.postJoinQuestions")}
          description={t("onboarding.settings.postJoinStatus", {
            covered: coveredCount,
            total: publicChannels.length
          })}
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onClick={() => setPage("postJoin")}
        />
        <SettingsActionRow
          title={t("guide.title")}
          description={
            guide?.enabled
              ? t("guide.settings.status", {
                  todos: guide.todos.length,
                  resources: guide.resources.length
                })
              : t("guide.settings.statusOff")
          }
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onClick={() => setPage("guide")}
        />
      </SettingsSection>
      {!questionsReady && (
        <Typography level="body-xs" color="warning" variant="plain">
          {t("onboarding.settings.incompleteQuestions")}
        </Typography>
      )}
    </Stack>
  );
});
