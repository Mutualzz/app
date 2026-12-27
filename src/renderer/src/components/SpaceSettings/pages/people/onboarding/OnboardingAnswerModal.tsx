import { Button } from "@components/Button";
import { ForumEmojiPicker } from "@components/Forum/ForumEmojiPicker";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  ONBOARDING_MAX_OPTION_CHANNELS,
  ONBOARDING_MAX_OPTION_ROLES
} from "@mutualzz/types";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  onboardingChannelItems,
  onboardingRoleItems
} from "./OnboardingChecklists";
import { OnboardingChipPicker } from "./OnboardingChipPicker";
import {
  isOptionComplete,
  type OnboardingOptionDraft
} from "./onboardingDraft";

const OPTION_TITLE_MAX = 50;
const OPTION_DESCRIPTION_MAX = 100;

interface Props {
  space: Space;
  initial: OnboardingOptionDraft;
  isNew: boolean;
  onSave: (option: OnboardingOptionDraft) => void;
  onDelete: () => void;
}

export const ModalField = ({
  label,
  description,
  children
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) => (
  <Stack direction="column" spacing={1}>
    <Stack direction="column" spacing={0.25}>
      <Typography
        level="body-xs"
        fontWeight={700}
        textColor="secondary"
        textTransform="uppercase"
      >
        {label}
      </Typography>
      {description && (
        <Typography level="body-xs" textColor="muted">
          {description}
        </Typography>
      )}
    </Stack>
    {children}
  </Stack>
);

export const OnboardingAnswerModal = observer(
  ({ space, initial, isNew, onSave, onDelete }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation(["space", "common"]);
    const { closeModal } = useModal();
    const [option, setOption] = useState(initial);

    const update = (changes: Partial<OnboardingOptionDraft>) =>
      setOption((current) => ({ ...current, ...changes }));

    const complete = isOptionComplete(option);
    const saveButton = (
      <Button
        color="primary"
        disabled={!complete}
        onClick={() => {
          onSave(option);
          closeModal();
        }}
      >
        {t("common:save")}
      </Button>
    );

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={4}
        width={480}
        maxWidth="90vw"
        maxHeight="85vh"
        overflow="auto"
      >
        <Typography level="h5" fontWeight="bold">
          {isNew
            ? t("onboarding.answer.addTitle")
            : t("onboarding.answer.editTitle")}
        </Typography>

        <ModalField label={t("onboarding.answer.title")}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <ForumEmojiPicker
              spaceId={space.id}
              label={t("onboarding.answer.emoji")}
              value={{
                emojiId: option.emojiId,
                emojiName: option.emojiUnicode
              }}
              onChange={(emoji) =>
                update({
                  emojiId: emoji.emojiId,
                  emojiUnicode: emoji.emojiId ? null : emoji.emojiName
                })
              }
            />
            <Input
              type="text"
              fullWidth
              autoFocus
              value={option.title}
              maxLength={OPTION_TITLE_MAX}
              placeholder={t("onboarding.answer.titlePlaceholder")}
              aria-label={t("onboarding.answer.title")}
              onChange={(event) => update({ title: event.target.value })}
            />
          </Stack>
        </ModalField>

        <ModalField label={t("onboarding.answer.description")}>
          <Input
            type="text"
            fullWidth
            value={option.description}
            maxLength={OPTION_DESCRIPTION_MAX}
            placeholder={t("onboarding.answer.descriptionPlaceholder")}
            aria-label={t("onboarding.answer.description")}
            onChange={(event) => update({ description: event.target.value })}
          />
        </ModalField>

        <ModalField
          label={t("onboarding.answer.channels")}
          description={t("onboarding.answer.channelsDescription")}
        >
          <OnboardingChipPicker
            items={onboardingChannelItems(
              space,
              t("onboarding.answer.categoryHint")
            )}
            selected={option.channelIds}
            max={ONBOARDING_MAX_OPTION_CHANNELS}
            addLabel={t("onboarding.answer.addChannel")}
            searchPlaceholder={t("onboarding.answer.searchChannels")}
            emptyLabel={t("onboarding.answer.noMatches")}
            onChange={(channelIds) => update({ channelIds })}
          />
        </ModalField>

        <ModalField
          label={t("onboarding.answer.roles")}
          description={t("onboarding.answer.rolesDescription")}
        >
          <OnboardingChipPicker
            items={onboardingRoleItems(space, {
              unsafe: t("onboarding.settings.roleUnsafe"),
              aboveYou: t("onboarding.settings.roleAboveYou")
            })}
            selected={option.roleIds}
            max={ONBOARDING_MAX_OPTION_ROLES}
            addLabel={t("onboarding.answer.addRole")}
            searchPlaceholder={t("onboarding.answer.searchRoles")}
            emptyLabel={t("onboarding.answer.noMatches")}
            onChange={(roleIds) => update({ roleIds })}
          />
        </ModalField>

        <Stack direction="row" alignItems="center" spacing={1.25}>
          {!isNew && (
            <Button
              color="danger"
              variant="plain"
              onClick={() => {
                onDelete();
                closeModal();
              }}
            >
              {t("onboarding.answer.delete")}
            </Button>
          )}
          <Stack flex={1} />
          <Button color="neutral" onClick={() => closeModal()}>
            {t("common:cancel")}
          </Button>
          {complete ? (
            saveButton
          ) : (
            <Tooltip content={t("onboarding.answer.incomplete")}>
              <span>{saveButton}</span>
            </Tooltip>
          )}
        </Stack>
      </Paper>
    );
  }
);
