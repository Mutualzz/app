import { Button } from "@components/Button";
import { ChannelName } from "@components/Channel/ChannelName";
import { Paper } from "@components/Paper";
import { ModalField } from "@components/SpaceSettings/pages/people/onboarding/OnboardingAnswerModal";
import {
  onboardingChannelItems,
  onboardingRoleItems
} from "@components/SpaceSettings/pages/people/onboarding/OnboardingChecklists";
import { OnboardingChipPicker } from "@components/SpaceSettings/pages/people/onboarding/OnboardingChipPicker";
import { Tooltip } from "@components/Tooltip";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useAppStore } from "@hooks/useStores";
import { AUTOMOD_TIMEOUT_OPTIONS, formatRestError } from "@mutualzz/client";
import {
  type APIAutoModRule,
  AUTOMOD_ALLOWED_ACTIONS,
  AUTOMOD_CUSTOM_MESSAGE_MAX_LENGTH,
  AUTOMOD_EXEMPT_CHANNELS_MAX,
  AUTOMOD_EXEMPT_ROLES_MAX,
  AUTOMOD_KEYWORD_MAX_COUNT,
  AUTOMOD_MENTION_LIMIT_MAX,
  AUTOMOD_REGEX_MAX_COUNT,
  AUTOMOD_RULE_NAME_MAX_LENGTH,
  AUTOMOD_SPAM_THRESHOLDS,
  AutoModActionType,
  AutoModKeywordPreset,
  AutoModTriggerType,
  ChannelType
} from "@mutualzz/types";
import {
  Divider,
  Input,
  Option,
  Select,
  Stack,
  Textarea,
  Typography
} from "@mutualzz/ui-web";
import {
  automodRuleIssues,
  createAutoModRuleSchema
} from "@mutualzz/validators";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  AUTOMOD_EDITOR_MODAL_ID,
  AUTOMOD_RULES_QUERY_KEY,
  type AutoModRuleDraft,
  draftActions,
  draftFromRule,
  draftMetadata,
  PRESET_KEYS,
  SPAM_CHECK_KEYS,
  splitKeywords,
  splitLines,
  TRIGGER_TYPE_KEYS
} from "./automod.utils";

interface Props {
  space: Space;
  triggerType: AutoModTriggerType;
  rule: APIAutoModRule | null;
}

const PRESETS = [
  AutoModKeywordPreset.Profanity,
  AutoModKeywordPreset.SexualContent,
  AutoModKeywordPreset.Slurs
];

export const AutoModRuleEditor = observer(
  ({ space, triggerType, rule }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation(["space", "common"]);
    const { closeModal } = useModal();
    const queryClient = useQueryClient();
    const confirmDelete = useConfirmDelete();
    const typeKey = TRIGGER_TYPE_KEYS[triggerType];
    const [draft, setDraft] = useState<AutoModRuleDraft>(() =>
      draftFromRule(rule, t(`automod.types.${typeKey}.defaultName`))
    );

    const update = (changes: Partial<AutoModRuleDraft>) =>
      setDraft((current) => ({ ...current, ...changes }));

    const me = space.members.me;
    const canTimeout = !!me?.hasAnyPermission([
      "Administrator",
      "ModerateMembers"
    ]);
    const allowedActions = AUTOMOD_ALLOWED_ACTIONS[triggerType];
    const usesKeywords =
      triggerType === AutoModTriggerType.Keyword ||
      triggerType === AutoModTriggerType.MemberProfile;
    const isProfile = triggerType === AutoModTriggerType.MemberProfile;
    const textChannels = space.channels.filter(
      (channel) => channel.type === ChannelType.Text
    );

    const metadata = draftMetadata(triggerType, draft);
    const actions = draftActions(triggerType, draft);
    const body = {
      name: draft.name.trim(),
      triggerMetadata: metadata,
      actions,
      exemptRoleIds: draft.exemptRoleIds,
      exemptChannelIds: draft.exemptChannelIds
    };
    const complete =
      createAutoModRuleSchema.safeParse({ ...body, triggerType }).success &&
      automodRuleIssues(triggerType, metadata, actions).length === 0 &&
      (!draft.alert || !!draft.alertChannelId);

    const refresh = () =>
      queryClient.invalidateQueries({
        queryKey: AUTOMOD_RULES_QUERY_KEY(space.id)
      });

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: () =>
        rule
          ? app.rest.patch(`/spaces/${space.id}/automod/rules/${rule.id}`, body)
          : app.rest.post(`/spaces/${space.id}/automod/rules`, {
              ...body,
              triggerType,
              enabled: true
            }),
      onSuccess: () => {
        void refresh();
        toast.success(t("automod.editor.saved"));
        closeModal(AUTOMOD_EDITOR_MODAL_ID);
      },
      onError: (error) =>
        toast.error(formatRestError(error, t("profile.genericError")))
    });

    const deleteRule = () =>
      app.rest
        .delete(`/spaces/${space.id}/automod/rules/${rule?.id}`)
        .then(() => {
          void refresh();
          toast.success(t("automod.editor.deleted"));
          closeModal(AUTOMOD_EDITOR_MODAL_ID);
        })
        .catch((error) => {
          toast.error(formatRestError(error, t("profile.genericError")));
          throw error;
        });

    const keywordCount = splitKeywords(draft.keywordsText).length;
    const regexCount = splitLines(draft.regexText).length;

    const saveButton = (
      <Button
        color="primary"
        disabled={!complete || saving}
        loading={saving}
        onClick={() => save()}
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
        width={560}
        maxWidth="90vw"
        maxHeight="85vh"
        overflow="auto"
      >
        <Stack direction="column" spacing={0.5}>
          <Typography level="h5" fontWeight="bold">
            {rule
              ? t("automod.editor.editTitle")
              : t("automod.editor.createTitle")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t(`automod.types.${typeKey}.title`)}
          </Typography>
        </Stack>

        <ModalField label={t("automod.editor.name")}>
          <Input
            type="text"
            fullWidth
            value={draft.name}
            maxLength={AUTOMOD_RULE_NAME_MAX_LENGTH}
            aria-label={t("automod.editor.name")}
            onChange={(event) => update({ name: event.target.value })}
          />
        </ModalField>

        {usesKeywords && (
          <>
            <ModalField
              label={t("automod.editor.keywords")}
              description={t("automod.editor.keywordsDescription")}
            >
              <Textarea
                value={draft.keywordsText}
                rows={4}
                placeholder={t("automod.editor.keywordsPlaceholder")}
                aria-label={t("automod.editor.keywords")}
                onChange={(event) =>
                  update({ keywordsText: event.target.value })
                }
              />
              <Typography
                level="body-xs"
                textColor={
                  keywordCount > AUTOMOD_KEYWORD_MAX_COUNT ? undefined : "muted"
                }
                color={
                  keywordCount > AUTOMOD_KEYWORD_MAX_COUNT
                    ? "danger"
                    : undefined
                }
              >
                {t("automod.editor.count", {
                  count: keywordCount,
                  max: AUTOMOD_KEYWORD_MAX_COUNT
                })}
              </Typography>
            </ModalField>
            <ModalField
              label={t("automod.editor.regex")}
              description={t("automod.editor.regexDescription")}
            >
              <Textarea
                value={draft.regexText}
                rows={3}
                placeholder={t("automod.editor.regexPlaceholder")}
                aria-label={t("automod.editor.regex")}
                css={{ fontFamily: "monospace" }}
                onChange={(event) => update({ regexText: event.target.value })}
              />
              <Typography
                level="body-xs"
                textColor={
                  regexCount > AUTOMOD_REGEX_MAX_COUNT ? undefined : "muted"
                }
                color={
                  regexCount > AUTOMOD_REGEX_MAX_COUNT ? "danger" : undefined
                }
              >
                {t("automod.editor.count", {
                  count: regexCount,
                  max: AUTOMOD_REGEX_MAX_COUNT
                })}
              </Typography>
            </ModalField>
          </>
        )}

        {triggerType === AutoModTriggerType.KeywordPreset && (
          <ModalField label={t("automod.editor.presets")}>
            <Stack direction="column" spacing={2}>
              {PRESETS.map((preset) => (
                <SettingsToggleRow
                  key={preset}
                  title={t(
                    `automod.editor.presetNames.${PRESET_KEYS[preset]}.title`
                  )}
                  description={t(
                    `automod.editor.presetNames.${PRESET_KEYS[preset]}.description`
                  )}
                  checked={draft.presets.includes(preset)}
                  onChange={(checked) =>
                    update({
                      presets: checked
                        ? [...draft.presets, preset]
                        : draft.presets.filter((entry) => entry !== preset)
                    })
                  }
                />
              ))}
            </Stack>
          </ModalField>
        )}

        {(usesKeywords || triggerType === AutoModTriggerType.KeywordPreset) && (
          <ModalField
            label={t("automod.editor.allowList")}
            description={t("automod.editor.allowListDescription")}
          >
            <Textarea
              value={draft.allowText}
              rows={2}
              aria-label={t("automod.editor.allowList")}
              onChange={(event) => update({ allowText: event.target.value })}
            />
          </ModalField>
        )}

        {triggerType === AutoModTriggerType.MentionSpam && (
          <ModalField
            label={t("automod.editor.mentionLimit")}
            description={t("automod.editor.mentionLimitDescription")}
          >
            <Input
              type="number"
              min={1}
              max={AUTOMOD_MENTION_LIMIT_MAX}
              value={draft.mentionLimit}
              aria-label={t("automod.editor.mentionLimit")}
              onChange={(event) =>
                update({
                  mentionLimit: Math.min(
                    AUTOMOD_MENTION_LIMIT_MAX,
                    Math.max(1, Number(event.target.value) || 1)
                  )
                })
              }
            />
          </ModalField>
        )}

        {triggerType === AutoModTriggerType.Spam && (
          <ModalField label={t("automod.editor.spamChecks")}>
            <Stack direction="column" spacing={2}>
              {SPAM_CHECK_KEYS.map((check) => (
                <SettingsToggleRow
                  key={check}
                  title={t(`automod.editor.spamCheck.${check}.title`)}
                  description={t(
                    `automod.editor.spamCheck.${check}.description`,
                    {
                      count: AUTOMOD_SPAM_THRESHOLDS[check].count,
                      perMessage: AUTOMOD_SPAM_THRESHOLDS.linkFloods.perMessage,
                      seconds:
                        AUTOMOD_SPAM_THRESHOLDS.fastFlooding.windowSeconds
                    }
                  )}
                  checked={draft.spam[check]}
                  onChange={(checked) =>
                    update({ spam: { ...draft.spam, [check]: checked } })
                  }
                />
              ))}
            </Stack>
          </ModalField>
        )}

        <Divider lineColor="muted" css={{ opacity: 0.25 }} />

        <ModalField
          label={t("automod.editor.actions")}
          description={t("automod.editor.actionsDescription")}
        >
          <Stack direction="column" spacing={2.5}>
            <Stack direction="column" spacing={1.25}>
              <SettingsToggleRow
                title={t("automod.editor.blockMessage.title")}
                description={
                  isProfile
                    ? t("automod.editor.blockMessage.profileDescription")
                    : t("automod.editor.blockMessage.description")
                }
                checked={draft.block}
                onChange={(checked) => update({ block: checked })}
              />
              {draft.block && (
                <Input
                  type="text"
                  fullWidth
                  value={draft.customMessage}
                  maxLength={AUTOMOD_CUSTOM_MESSAGE_MAX_LENGTH}
                  placeholder={t("automod.editor.customMessagePlaceholder")}
                  aria-label={t("automod.editor.customMessage")}
                  onChange={(event) =>
                    update({ customMessage: event.target.value })
                  }
                />
              )}
            </Stack>

            <Stack direction="column" spacing={1.25}>
              <SettingsToggleRow
                title={t("automod.editor.sendAlert.title")}
                description={t("automod.editor.sendAlert.description")}
                checked={draft.alert}
                onChange={(checked) => update({ alert: checked })}
              />
              {draft.alert && (
                <Select
                  color="neutral"
                  aria-label={t("automod.editor.alertChannel")}
                  placeholder={t("automod.editor.pickChannel")}
                  value={draft.alertChannelId ?? undefined}
                  onValueChange={(value) =>
                    update({ alertChannelId: String(value) })
                  }
                >
                  {textChannels.map((channel) => (
                    <Option key={channel.id} value={channel.id}>
                      <ChannelName
                        prefix="#"
                        name={channel.name}
                        spaceId={space.id}
                      />
                    </Option>
                  ))}
                </Select>
              )}
            </Stack>

            {allowedActions.includes(AutoModActionType.Timeout) && (
              <Stack direction="column" spacing={1.25}>
                <SettingsToggleRow
                  title={t("automod.editor.timeout.title")}
                  description={
                    canTimeout
                      ? t("automod.editor.timeout.description")
                      : t("automod.editor.timeoutNeedsPermission")
                  }
                  checked={draft.timeout}
                  disabled={!canTimeout && !draft.timeout}
                  onChange={(checked) => update({ timeout: checked })}
                />
                {draft.timeout && (
                  <Select
                    color="neutral"
                    aria-label={t("automod.editor.timeoutDuration")}
                    value={String(draft.timeoutSeconds)}
                    onValueChange={(value) =>
                      update({ timeoutSeconds: Number(value) })
                    }
                  >
                    {AUTOMOD_TIMEOUT_OPTIONS.map((option) => (
                      <Option
                        key={option.seconds}
                        value={String(option.seconds)}
                      >
                        {t(`moderation.timeoutDurations.${option.key}`)}
                      </Option>
                    ))}
                  </Select>
                )}
              </Stack>
            )}
          </Stack>
        </ModalField>

        <Divider lineColor="muted" css={{ opacity: 0.25 }} />

        <ModalField
          label={t("automod.editor.exemptRoles")}
          description={t("automod.editor.exemptRolesDescription")}
        >
          <OnboardingChipPicker
            items={onboardingRoleItems(space, { unsafe: "", aboveYou: "" })
              .filter((item) => item.id !== space.id)
              .map(({ disabledReason: _disabledReason, ...item }) => item)}
            selected={draft.exemptRoleIds}
            max={AUTOMOD_EXEMPT_ROLES_MAX}
            addLabel={t("automod.editor.addRole")}
            searchPlaceholder={t("automod.editor.searchRoles")}
            emptyLabel={t("automod.editor.noMatches")}
            onChange={(exemptRoleIds) => update({ exemptRoleIds })}
          />
        </ModalField>

        {!isProfile && (
          <ModalField
            label={t("automod.editor.exemptChannels")}
            description={t("automod.editor.exemptChannelsDescription")}
          >
            <OnboardingChipPicker
              items={onboardingChannelItems(
                space,
                t("automod.editor.categoryHint")
              )}
              selected={draft.exemptChannelIds}
              max={AUTOMOD_EXEMPT_CHANNELS_MAX}
              addLabel={t("automod.editor.addChannel")}
              searchPlaceholder={t("automod.editor.searchChannels")}
              emptyLabel={t("automod.editor.noMatches")}
              onChange={(exemptChannelIds) => update({ exemptChannelIds })}
            />
          </ModalField>
        )}

        <Stack direction="row" alignItems="center" spacing={1.25}>
          {rule && (
            <Button
              color="danger"
              variant="plain"
              onClick={(event) =>
                confirmDelete({
                  event,
                  modalId: `automod-rule-delete-${rule.id}`,
                  title: t("automod.editor.delete"),
                  description: t("automod.editor.deleteBody", {
                    name: rule.name
                  }),
                  onConfirm: deleteRule
                })
              }
            >
              {t("automod.editor.delete")}
            </Button>
          )}
          <Stack flex={1} />
          <Button color="neutral" onClick={() => closeModal()}>
            {t("common:cancel")}
          </Button>
          {complete ? (
            saveButton
          ) : (
            <Tooltip content={t("automod.editor.incomplete")}>
              <span>{saveButton}</span>
            </Tooltip>
          )}
        </Stack>
      </Paper>
    );
  }
);
