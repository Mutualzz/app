import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  OnboardingAnswerGrid,
  OnboardingAnswerTile
} from "@components/SpaceOnboarding/OnboardingAnswerTile";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ONBOARDING_MAX_OPTIONS } from "@mutualzz/types";
import { Checkbox, Input, Stack, Typography } from "@mutualzz/ui-web";
import {
  CaretDownIcon,
  CaretUpIcon,
  DotsSixVerticalIcon,
  PlusCircleIcon,
  TrashIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OnboardingAnswerModal } from "./OnboardingAnswerModal";
import {
  emptyOption,
  isPromptComplete,
  type OnboardingOptionDraft,
  type OnboardingPromptDraft
} from "./onboardingDraft";

const PROMPT_TITLE_MAX = 100;

interface Props {
  space: Space;
  prompt: OnboardingPromptDraft;
  number: number;
  onChange: (prompt: OnboardingPromptDraft) => void;
  onDelete: () => void;
}

export const OnboardingQuestionCard = observer(
  ({ space, prompt, number, onChange, onDelete }: Props) => {
    const { t } = useTranslation("space");
    const { openModal } = useModal();
    const [collapsed, setCollapsed] = useState(false);
    const {
      attributes,
      listeners,
      setNodeRef,
      setActivatorNodeRef,
      transform,
      transition,
      isDragging
    } = useSortable({ id: prompt.key });

    const update = (changes: Partial<OnboardingPromptDraft>) =>
      onChange({ ...prompt, ...changes });

    const saveOption = (option: OnboardingOptionDraft) =>
      update({
        options: prompt.options.some((item) => item.key === option.key)
          ? prompt.options.map((item) =>
              item.key === option.key ? option : item
            )
          : [...prompt.options, option]
      });

    const openAnswer = (option: OnboardingOptionDraft, isNew: boolean) =>
      openModal(
        "space-onboarding-answer",
        <OnboardingAnswerModal
          space={space}
          initial={option}
          isNew={isNew}
          onSave={saveOption}
          onDelete={() =>
            update({
              options: prompt.options.filter((item) => item.key !== option.key)
            })
          }
        />
      );

    const touched = prompt.title.trim().length > 0 || prompt.options.length > 0;
    const toggleLabel = collapsed
      ? t("onboarding.question.expand")
      : t("onboarding.question.collapse");

    return (
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        css={{
          position: "relative",
          zIndex: isDragging ? 1 : undefined,
          opacity: isDragging ? 0.8 : 1
        }}
      >
        <SettingsCard spacing={2}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <span
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={t("onboarding.question.reorder")}
              css={{
                display: "flex",
                cursor: "grab",
                opacity: 0.5,
                touchAction: "none"
              }}
            >
              <DotsSixVerticalIcon size={18} />
            </span>
            <Typography level="body-md" fontWeight={600} flex={1} minWidth={0}>
              {collapsed && prompt.title.trim()
                ? `${t("onboarding.question.number", { number })} · ${prompt.title}`
                : t("onboarding.question.number", { number })}
            </Typography>
            <Tooltip content={t("onboarding.question.delete")}>
              <IconButton
                size="sm"
                variant="plain"
                color="danger"
                aria-label={t("onboarding.question.delete")}
                onClick={onDelete}
              >
                <TrashIcon weight="fill" />
              </IconButton>
            </Tooltip>
            <Tooltip content={toggleLabel}>
              <IconButton
                size="sm"
                variant="plain"
                color="neutral"
                aria-label={toggleLabel}
                aria-expanded={!collapsed}
                onClick={() => setCollapsed(!collapsed)}
              >
                {collapsed ? (
                  <CaretDownIcon weight="bold" />
                ) : (
                  <CaretUpIcon weight="bold" />
                )}
              </IconButton>
            </Tooltip>
          </Stack>

          {!collapsed && (
            <>
              <Input
                type="text"
                fullWidth
                value={prompt.title}
                maxLength={PROMPT_TITLE_MAX}
                placeholder={t("onboarding.question.titlePlaceholder")}
                aria-label={t("onboarding.question.title")}
                onChange={(event) => update({ title: event.target.value })}
              />

              <Typography level="body-sm" fontWeight={600}>
                {t("onboarding.question.availableAnswers", {
                  current: prompt.options.length,
                  max: ONBOARDING_MAX_OPTIONS
                })}
              </Typography>

              <OnboardingAnswerGrid columns={2}>
                {prompt.options.map((option) => (
                  <OnboardingAnswerTile
                    key={option.key}
                    emojiId={option.emojiId}
                    emojiUnicode={option.emojiUnicode}
                    title={option.title}
                    description={option.description || undefined}
                    onClick={() => openAnswer(option, false)}
                  />
                ))}
                {prompt.options.length < ONBOARDING_MAX_OPTIONS && (
                  <OnboardingAnswerTile
                    dashed
                    icon={<PlusCircleIcon size={24} weight="fill" />}
                    title={t("onboarding.question.addAnswer")}
                    onClick={() => openAnswer(emptyOption(), true)}
                  />
                )}
              </OnboardingAnswerGrid>

              <Stack direction="row" flexWrap="wrap" spacing={3} rowGap={1.5}>
                <Checkbox
                  size="sm"
                  label={t("onboarding.question.allowMultiple")}
                  checked={!prompt.singleSelect}
                  onChange={() =>
                    update({ singleSelect: !prompt.singleSelect })
                  }
                />
                {prompt.inOnboarding && (
                  <Checkbox
                    size="sm"
                    label={t("onboarding.question.required")}
                    checked={prompt.required}
                    onChange={() => update({ required: !prompt.required })}
                  />
                )}
              </Stack>
            </>
          )}

          {touched && !isPromptComplete(prompt) && (
            <Typography level="body-xs" color="danger" variant="plain">
              {t("onboarding.question.incomplete")}
            </Typography>
          )}
        </SettingsCard>
      </div>
    );
  }
);
