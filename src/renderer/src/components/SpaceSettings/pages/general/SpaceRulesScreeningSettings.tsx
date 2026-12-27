import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { DashedAddButton } from "@components/SpaceSettings/pages/people/onboarding/DashedAddButton";
import {
  spaceRulesQueryKey,
  useSpaceRules
} from "@components/SpaceRules/spaceRules.utils";
import { Tooltip } from "@components/Tooltip";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceRules,
  type HttpException,
  SPACE_RULE_MAX_LENGTH,
  SPACE_RULES_MAX
} from "@mutualzz/types";
import { Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface RulesDraft {
  enabled: boolean;
  rules: string[];
}

const toDraft = (source: APISpaceRules | undefined): RulesDraft => ({
  enabled: source?.enabled ?? false,
  rules: source?.rules ?? []
});

const sameDraft = (left: RulesDraft, right: RulesDraft) =>
  left.enabled === right.enabled &&
  left.rules.length === right.rules.length &&
  left.rules.every((rule, index) => rule === right.rules[index]);

interface Props {
  space: Space;
}

export const SpaceRulesScreeningSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("space");
  const { data, isLoading } = useSpaceRules(space.id);
  const [draft, setDraft] = useState<RulesDraft>(() => toDraft(data));

  useEffect(() => {
    if (data) setDraft(toDraft(data));
  }, [data]);

  const saved = toDraft(data);
  const trimmedRules = draft.rules.map((rule) => rule.trim());
  const hasEmptyRule = trimmedRules.some((rule) => rule.length === 0);
  const canEnable = trimmedRules.length > 0 && !hasEmptyRule;
  const dirty = !isLoading && !sameDraft(draft, saved);

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.put<APISpaceRules, RulesDraft>(`/spaces/${space.id}/rules`, {
        enabled: draft.enabled,
        rules: trimmedRules
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(spaceRulesQueryKey(space.id), updated);
      space.rulesScreeningEnabled = updated.enabled;
      setDraft(toDraft(updated));
      toast.success(t("rules.settings.saved"));
    },
    onError: (error: HttpException) =>
      toast.error(
        error.errors?.[0]?.message ??
          error.message ??
          t("rules.settings.saveFailed")
      )
  });

  useSettingsDraft({
    dirty,
    saving,
    canSave: !hasEmptyRule && (!draft.enabled || canEnable),
    onSave: save,
    onReset: () => setDraft(saved)
  });

  const updateRule = (index: number, value: string) =>
    setDraft((current) => ({
      ...current,
      rules: current.rules.map((rule, ruleIndex) =>
        ruleIndex === index ? value : rule
      )
    }));

  const removeRule = (index: number) =>
    setDraft((current) => {
      const rules = current.rules.filter((_, ruleIndex) => ruleIndex !== index);
      return { enabled: rules.length > 0 && current.enabled, rules };
    });

  return (
    <Stack direction="column" spacing={2.5}>
      <Stack direction="column" spacing={0.5}>
        <Typography level="h6" fontWeight="bold">
          {t("rules.settings.title")}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {t("rules.settings.description")}
        </Typography>
      </Stack>

      <SettingsSection>
        <SettingsToggleRow
          title={t("rules.settings.enable")}
          description={
            canEnable
              ? t("rules.settings.enableDescription")
              : t("rules.settings.needsRule")
          }
          checked={draft.enabled}
          disabled={saving || isLoading || (!draft.enabled && !canEnable)}
          onChange={(enabled) =>
            setDraft((current) => ({ ...current, enabled }))
          }
        />
      </SettingsSection>

      <Stack direction="column" spacing={1}>
        {draft.rules.map((rule, index) => (
          <Paper
            key={index}
            elevation={2}
            direction="row"
            alignItems="flex-start"
            spacing={1.5}
            p={1.5}
            borderRadius={8}
          >
            <Typography
              level="body-md"
              fontWeight="bold"
              pt={1}
              css={{ flexShrink: 0 }}
            >
              {index + 1}.
            </Typography>
            <Stack direction="column" flex={1} minWidth={0}>
              <Textarea
                value={rule}
                rows={2}
                maxLength={SPACE_RULE_MAX_LENGTH}
                disabled={saving}
                placeholder={t("rules.settings.rulePlaceholder")}
                aria-label={t("rules.settings.ruleLabel", {
                  number: index + 1
                })}
                onChange={(event) => updateRule(index, event.target.value)}
              />
            </Stack>
            <Tooltip content={t("rules.settings.removeRule")}>
              <IconButton
                size="sm"
                variant="plain"
                color="danger"
                disabled={saving}
                aria-label={t("rules.settings.removeRule")}
                onClick={() => removeRule(index)}
              >
                <TrashIcon />
              </IconButton>
            </Tooltip>
          </Paper>
        ))}
        {draft.rules.length < SPACE_RULES_MAX && (
          <DashedAddButton
            label={t("rules.settings.addRule", {
              count: draft.rules.length,
              max: SPACE_RULES_MAX
            })}
            disabled={saving || isLoading}
            onClick={() =>
              setDraft((current) => ({
                ...current,
                rules: [...current.rules, ""]
              }))
            }
          />
        )}
      </Stack>
    </Stack>
  );
});
